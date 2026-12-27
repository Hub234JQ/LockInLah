/* LockInLah - Court Finder. Opens ActiveSG on the right sport, day and hall in one tap, and keeps your own bookings with a reminder.
   ActiveSG only shows its free slots to a person in a browser, so this page links to them and never copies or guesses them.
   Hall names and places were read from ActiveSG's public hall lists on 25 Dec 2026. Your location is used on this device only and not kept. */
(function () {
  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'amlq-courts', SITE = 'https://activesg.gov.sg/facility-bookings/activities/', DAYS = 13;
  const SPORTS = { b: ['Badminton', 'YLONatwvqJfikKOmB5N9U'], t: ['Table tennis', 'lpa7rfS4ShmUUt7XsFJlD'], p: ['Pickleball', 'BPQihVHITc7IPGorVeB2Y'], k: ['Basketball', 'CyIu0PE42fqR0SHD7XwMB'], v: ['Volleyball', '3HIXIVGIe4qgenT2kKc3F'], n: ['Tennis', 'B0KovYOcQun1mA4VowDq0'], s: ['Squash', 'LpU5wm359gvhKzEvHFt6F'] };
  /* OnePA (community club) halls: links only, the site needs no login to look */
  const PA = { b: 'BADMINTON COURTS', t: 'TABLE TENNIS ROOM' }, paLink = s => 'https://www.onepa.gov.sg/facilities/search?facility=' + encodeURIComponent(PA[s]);
  const KINDS = { all: 'All', sport: 'Sport centres', school: 'Schools', fav: 'Saved' };
  const HALLS = `ZzOIBo3bAxKtZbDfRyxlM|ActiveSG Courts @ Farrer Park|1.3085|103.8505|p
Yc4uczgA8kzc9UDaUfAWS|ActiveSG Sport Park @ Bedok North|1.3265|103.9378|pk
SkHvZCbrLG5YKE1mDcUXV|ActiveSG Sport Village @ Jurong Town Outdoor Pickleball Courts|1.3322|103.7202|p
YdAWuvRWteCWjKfnHSUVa|ActiveSG Sport Village @ Jurong Town Tennis Courts|1.3322|103.7202|n
d1LKU6XBvvhYccrUbpvqF|Admiralty PS|1.4426|103.8|b
PvhdUQ2KY3WRjek2YRjsR|Ahmad Ibrahim PS|1.4332|103.8329|k
7bg9Z7WtSvoLMpgxWGjTs|Ahmad Ibrahim SS|1.4361|103.8297|b
1H7SSWewlpNYu9cmoXPn2|Anchor Green PS|1.3904|103.8872|b
i2gVzIPBgPFpwaZ8zEQSr|Anderson SS|1.3743|103.8516|p
zmOAv5FPai8EuPpHBvmi2|Ang Mo Kio PS|1.3693|103.8396|b
w4BdEnmBot9EltIpIFrBz|Ang Mo Kio SS|1.3673|103.8422|v
VXAqoOIakjxXRo9we6zcI|Bartley SS|1.34|103.8828|v
9zE1soYz9gKof24042MyX|Beacon PS|1.3839|103.7736|b
063L3ZyshZUjdw8xxgUpK|Beatty SS|1.3418|103.8523|b
PgIZQ3UXAZU2wnH1dcFc6|Bedok Green PS|1.3234|103.9379|b
ViDRjifxeezMw2VQFMmNG|Bedok Green SS|1.3345|103.935|k
5TIAp1oDwn8B1grH4hoyi|Bedok South SS|1.3251|103.951|b
FIT9l3oqllcaote45oQAr|Bedok Stadium|1.3261|103.9388|p
niow1h8bvTWqvEjuooABc|Bendemeer PS|1.3218|103.8654|b
t9aTrkSIyYRuRo1Ucd3Xv|Bendemeer SS|1.3246|103.861|b
GdiZXcMkIKELrCkd90qBP|Bishan Clubhouse|1.3551|103.85|bkns
LpiaS3dnMUXa39CrtTm9w|Bishan Sport|1.3553|103.8509|bt
wfqNsxOYnCEBQ0kk5ENjq|Blangah Rise PS|1.2761|103.8086|b
eqzbNMrlMOTaSzDvEF05p|Boon Lay SS|1.3427|103.7019|b
DS2Y95tMEksERLSJfBSBz|Bowen SS|1.3704|103.8777|b
wpSdUk0uledoInNjK3Kaw|Bukit Canberra Sport|1.4483|103.8228|btp
WYfbYK8b8mvlTx7iiCIJp|Bukit Gombak Sport|1.3598|103.7523|b
hkYe7wP5WYRqj1pr7SxzO|Bukit Gombak Sport Centre Level 2|1.3598|103.7523|t
ZReBsLW8QTkzuFD1vyFkX|Bukit Panjang Government High School|1.3822|103.7384|b
AkB5NpkMVL7HCmB6DLppX|Bukit Panjang PS|1.3735|103.7694|b
jTPGVh1bbKq70nuvjqvR4|Bukit Timah PS|1.3377|103.7669|b
rzOCKx6ezbKcGKQWjSHlN|Bukit View SS|1.3457|103.7522|b
cK5gp9m2M5gVJK1qPPWNA|Burghley Squash Centre|1.3594|103.8605|s
eL74cEq9ibqBbz8EB3IAV|Burghley Tennis Centre|1.3594|103.8605|n
VXqvvqVIBrSFQEjUj7DCN|CHIJ St. Theresa's Convent (Secondary)|1.2754|103.8224|p
EhVMAAEMSQPdrpKw4yIaD|Canberra PS|1.4513|103.8159|b
2IUHiBUcoNimux7lmUt9h|Canberra SS|1.4532|103.8142|b
hy4Hsg4gHPM3y42YHZyL6|Cantonment PS|1.2755|103.84|b
Us0MaNzoJ6XwGGq2PY98h|Casuarina PS|1.3725|103.957|b
AxDehUxuPrlYSmWBAR3lc|Cedar PS|1.3357|103.8756|b
IftVzycvPKY3HYuyLhOYe|Changkat Changi SS|1.3395|103.9532|b
I5qnyIxLbwQYfZ1D6487A|Changkat PS|1.3402|103.9521|p
5DGt2dvHRGdHv0Eaz80WU|Choa Chu Kang Outdoor Courts|1.3906|103.748|p
jP33ehBA3lDjp34Lq7dEd|Choa Chu Kang Sport|1.3911|103.7485|bt
imshpGjtc4D2OPh47srkZ|Choa Chu Kang Tennis Centre|1.3906|103.748|n
8ojmbUdVNW4zxXqBZiIv6|Chongfu School (Primary)|1.4384|103.8393|p
liiH4YYsu0f3tlzWgC8I7|Christ Church SS|1.4266|103.7935|b
bbyJ7E5oIPvgA5J7jYNjN|Chua Chu Kang SS|1.3833|103.7551|b
hm9izl26PITbel1azTbfK|Chua Chu Kang SS Sheltered Court|1.3833|103.7551|k
gvm0T3nivySTC4zZq8LS0|Chung Cheng High School (Yishun)|1.4192|103.8374|v
nqi0R5foGPNhRJnVhbzlS|Clementi PS|1.3151|103.7631|b
fU1NDT1wfMMSGcB2GUPst|Clementi Sport|1.311|103.7649|btp
b3M3CTm1v4G0rpXK16X6t|Clementi Town SS|1.3155|103.762|b
u0aa06DkimDKERs98iY4J|Concord PS|1.3803|103.7366|b
S1a100KWjvY7ofteyu0fV|Crescent Girls' School (Secondary)|1.2933|103.8175|b
tbSZK9E1hKmgFgbKLmAF7|Damai SS|1.3369|103.9271|p
CQT4YYAq7wPkHGOuziyvg|Dazhong PS|1.3592|103.7485|b
CQErKjExi6tYRFXbvkHkm|Delta Outdoor Courts|1.2905|103.8206|p
a3jznoZlsfyJrl43Tbnog|Delta Sport|1.2905|103.8206|b
hK0lleSHLFmTTDEfLt627|Deyi SS|1.366|103.8525|b
YM1sJsXARXNlxz6P03QpJ|Dunearn SS|1.3636|103.7447|p
nTNUP5QWvkDFpWtbfue6R|Dunman High School|1.3|103.8829|b
5r8EUJDjosfkaF8qqezOU|East Spring PS|1.3527|103.9617|b
N2yRAN8hyCnQcEnZzPOOY|Edgefield PS|1.4001|103.9078|b
7z00lbn6Rqy3w4C46HLYf|Edgefield SS|1.4006|103.9027|b
Lz8NJiVKy0IDBs7afQnwj|Elias Park PS|1.3751|103.9453|b
PoDnMDAYOJPodLWuv8Gxp|Endeavour PS|1.4539|103.8172|b
S37sThPNt4FIIVVnf4rZF|Eunoia Junior College|1.3621|103.8413|b
mZ647YYImQ69PjoUNwR9C|Evergreen PS|1.4442|103.7946|b
em90xIJDPHM4mWUZu7BX7|Evergreen SS|1.4415|103.7941|v
60nSWItZURcz7nNpfGURO|Fairfield Methodist School (Primary)|1.301|103.7855|k
C6O7ioF0lISM2xfLNJuP4|Fairfield Methodist School (Secondary)|1.3016|103.7841|v
WHa3066PaItBKX5ZwvueP|Farrer Park PS|1.3124|103.8508|b
O0tvwIrzxdBw1jcWmjp7q|Fengshan PS|1.3298|103.9317|b
1KTMl9mhDvBeR0xRoHA9a|Fern Green PS|1.3973|103.8803|b
shhtJZhaNDmhhGmyznREq|First Toa Payoh PS|1.3403|103.8555|b
XD2qpAuXSv8yrvMgKxczH|Frontier PS|1.3364|103.6997|b
K7yb8O3NAWIWjXRBfl911|Fuhua SS|1.347|103.7265|b
XsuSgDDoI8aKGowjzD0aS|Gan Eng Seng PS|1.2856|103.8155|b
OF5B1wzuqUF01h842uuGa|Gan Eng Seng School (Secondary)|1.2891|103.8237|p
pSb2HypfjPg8TmbY3U1vZ|Gongshang PS|1.3571|103.9491|b
Qt0Viuhpm748aQSdYC2jU|Greendale PS|1.3965|103.9123|b
G65ReWFb3U4Y9yn4OieQZ|Greenridge PS|1.3859|103.7678|p
9SZuSjvI6tyRvV76JPvq6|Greenridge SS|1.3759|103.7645|b
NVJGPkAnTSvPQ4texdvIn|Greenridge SS Outdoor Court|1.3756|103.764|k
cPasd6r3T4OmhU8tYyocx|Greenwood PS|1.4399|103.8047|b
2vQVXKogKPojlagjzNxeX|Heartbeat @ Bedok ActiveSG Sport|1.3266|103.9318|b
OqZA3Nz20OqcnTsii3tbB|Heartbeat @ Bedok ActiveSG Sport Centre - Table Tennis Area|1.3266|103.9318|t
qFjN7QRByrxM5Ikhv9UQm|Heartbeat @ Bedok ActiveSG Tennis Centre|1.3266|103.9318|n
C8ukgfnOznV5fC203rB2A|Henry Park PS|1.3167|103.7843|b
862E1rcanYoNlxUaF7di2|Hillgrove SS|1.3527|103.753|p
43G9uDysqDko9zhnniGRT|Horizon PS|1.3996|103.9134|p
Uf0vp62dRNkrv1VCXZvZu|Hougang PS|1.3774|103.8808|v
hzrR3kvk8qcNWKRxkvUkb|Hougang SS|1.3776|103.8825|b
Z6A8EpcHcfy39qe2qse72|Hougang Sport|1.3704|103.8881|bp
8tp6R0nocRb6gmMPtgLZA|Hougang Stadium|1.3695|103.886|k
ENq6LYnuWO6WhORMJO485|Hougang Swimming Complex|1.3697|103.8875|t
7Gkwfqhh4iShnyRIZBs2W|Hua Yi SS|1.3523|103.7218|b
AJ13GOe1e0Tg6RCjS2ZcM|Innova PS|1.429|103.7906|b
BZAkV6o3rmqHMFgGgfPQa|Jiemin PS|1.4277|103.8304|b
zrRY1f5GItJnx6rWeK0IL|Jing Shan PS|1.372|103.8518|b
WQ5jYOu6iz6oNXh5ZRufT|Junyuan PS|1.3479|103.9392|p
oN4FezUSD6tOmATK2CLaY|Junyuan SS|1.3536|103.9339|b
vrkrAMmmGiSIaj7FEMcjx|Jurong East Sport|1.3465|103.7291|btp
mT18pHAasvGbG4OZQoAZg|Jurong East Sport Centre - Table Tennis Area|1.3465|103.7291|t
TlFhZlTkrTBo9MKN9kxhK|Jurong PS|1.3484|103.7332|b
IzBcR11fYSeByAUYgp5v6|Jurong SS|1.33|103.724|b
iQYIzofibpiGOEHMDZTXr|Jurong West Sport|1.3382|103.6939|b
qXiMKMDWVRE910IjDSnK7|Jurong West Sport Centre - Table Tennis Area|1.3382|103.6939|t
QOnm0BqPTD3GiO9tgHBlP|Jurong West Tennis Centre|1.3382|103.6939|n
nmnGRpU0164zksMKaYrlH|Jurongville SS|1.3513|103.7289|b
38jZ5x0brJFyTZiI8YHZy|Kallang Squash Centre|1.3057|103.8788|s
pJtsNwSdC2fgSg5oWPdf1|Kallang Tennis Centre|1.3054|103.8795|n
kiyKUyVTnvoQTNWVFT4LH|Keming PS|1.3455|103.7564|b
d2S7vmFYh2IDPrrTjYEhc|Kranji SS|1.3901|103.7412|k
kOnZuc48plvOq7IthMY2U|Kuo Chuan Presbyterian PS|1.3494|103.855|b
wtPOP2jWFNljrMGjQzDui|Kuo Chuan Presbyterian SS|1.3502|103.855|v
AYfq2dsBbG3q71PK4nOEf|Lakeside PS|1.3382|103.7181|b
mkiyzkeIi9xLpa7bVT5lV|Lianhua PS|1.3542|103.7542|b
wkP0xH10TgRzCtxYN6f0S|Loyang View SS|1.3666|103.9569|bp
o9u4EdODPESt4PuHti9ba|MOE (Evans) Outdoor Facilities|1.3185|103.8191|kv
kEBJKrx1USi4BvQxwMMHs|MOE (Evans) Sport|1.3185|103.8191|bt
pFV24YjB1uCp9HrFOyVzv|MOE (Evans) Squash Centre|1.3185|103.8191|s
cmY6vBBIosLKmRW6pdFB1|MOE (Evans) Tennis Centre|1.3185|103.8191|n
Vpp2LXTBGVEWe6rgRDeve|Marsiling PS|1.4338|103.7736|b
Jrqeq5n0xbmdniQTcUplu|Marsiling SS|1.4366|103.776|b
wSigiNiu1ozPZPM74lovp|Mayflower SS|1.3683|103.8354|b
NZcfdXsDnvyDZyodX2QaN|Meridian PS|1.3755|103.935|b
UAeAo7CCXS8viX5UnapTG|Meridian SS|1.3672|103.949|b
wc2KvqBCDNEx83wjxOowj|Methodist Girls' School Hall (Primary)|1.3327|103.7834|k
9xSuZWbtHZ7l39uMmIxz8|Nan Hua High School|1.3081|103.7686|k
ocgrkI20rlbnrzm0Hnu0c|Nanyang PS|1.3211|103.8077|p
6lXgdvqI7YMdFvqK6EFCK|Naval Base PS|1.4163|103.8388|b
Ub9LlzrSwKKNuhDglA0mU|Naval Base SS|1.4194|103.8311|b
eQgzxFi3ixa2oyfW6FTGQ|New Town PS|1.2998|103.8|p
GvuqOzOuzHQclAIeVHGCj|New Town SS|1.3098|103.7732|b
MxokJ4BUcmoTlHPmUyFIx|North View PS|1.4275|103.8484|b
1sPQYX9V5NpYIfQSIvv6r|North Vista PS|1.3826|103.8963|b
5ozMPpwgFvTb6jWaHhUwU|North Vista SS|1.3811|103.8992|b
bJkfBR1JpkU2Tz42uBJ7d|Northland PS|1.4213|103.8408|b
jv4V4CoTt4zuzCwYh3rRX|Northland SS|1.4358|103.8401|b
TJB5eRejKVw8Iz1xMKjXP|Northoaks PS|1.4573|103.8141|b
osTnHplt9s99S9CGfprMX|Oasis PS|1.4051|103.9112|b
nqBpgnMrPN8u5LLfvyN2T|Our Tampines Hub - Community Auditorium|1.3535|103.9404|bt
ygrg7erh0IcuumCoyKNjN|Our Tampines Hub - Team Sports|1.3531|103.9404|kv
QAG9aSOv28TZ8lnurRqtA|Park View PS|1.378|103.9392|b
92y0epudFNS0wHbSdYZSq|Pasir Ris Crest SS|1.3728|103.9597|b
ZB70oL3yg99A7pXWNKhTY|Pasir Ris PS|1.3725|103.9629|p
Zgl7HQ7kn1abhxuCN7VFp|Pasir Ris SS|1.3542|103.949|b
TbIGpVpUxV6SZrxp9tPkB|Pasir Ris Sport|1.3741|103.9519|b
pM391eCCipwvaX7aL75By|Pasir Ris Sport Centre - Table Tennis Area|1.3741|103.9519|t
iAQ3gROSoA2tMUZKUFbni|Pasir Ris Tennis Centre|1.3741|103.9519|n
V0cHEdFG8rbptwBMI8yGd|Peicai SS|1.3595|103.87|b
94bmiFQAdLVfla9P4Slf2|Peirce SS|1.3667|103.8302|b
1bPUPjQLm6sCem8ewVJPW|Peiying PS|1.4174|103.8301|b
Fe4pq9qbZZkwHPYyWqRN8|Poi Ching School (Primary)|1.3577|103.9352|b
HYLnyy1HW62uCjbtiTiiw|Punggol Green PS|1.4017|103.8988|b
tckWqoLb1K2UBagZpBqB4|Punggol SS|1.4021|103.9092|b
PkyPuYb2yo8KCrL0DF4wF|Punggol Sheltered Courts|1.4086|103.9068|pn
r1RUuBQ0T56KJsHomqlXv|Punggol Sport|1.4086|103.9068|bp
z6psMlgLEFEC81bJ0ldb2|Punggol Table Tennis Area|1.4086|103.9068|t
tPnWNYnTEeMMK4TdSrA3n|Punggol Team Sport|1.4086|103.9068|v
fOf6EXbnJolxlMpVu8rqV|Punggol View PS|1.4051|103.9053|b
VZMrUxulVPVG24gl7Xrnx|Qifa PS|1.3133|103.7566|b
PQV0sZtKKATgkm0mE7sj4|Qihua PS|1.442|103.7883|b
leFoNGWfouhGjXYbR27EH|Queenstown PS|1.2955|103.8076|b
5OuHTQesKmt5vJ0hZ0gRE|Queensway SS|1.3002|103.8022|b
ELqczOCMqgGTO68hTrVD0|Radin Mas PS|1.2749|103.8241|b
p9fLGIN8JxS0irlxyBwXZ|Red Swastika School (Primary)|1.3332|103.9343|b
90m811nMHjVf4iGGkoPkf|Riverside SS|1.4411|103.7883|b
l7Nko7IX9xdfx3DiaCtZ4|Rivervale PS|1.3933|103.9045|b
mW5MuesdhdtgRlCHznxOw|Rulang PS|1.3467|103.7185|p
JMJsnnXCzfV7wkG2fCU4N|Sembawang PS|1.4457|103.8212|b
cWLPCOP0DaRp91TswPcbH|Seng Kang PS|1.3893|103.8995|b
eYMEyuJQ37svFGs7lRjXD|Seng Kang SS|1.3866|103.8984|b
RjmwZ5DpXxk9rUEXcP1Eq|Sengkang Green PS|1.3925|103.875|b
5Z64Jih8Cp9UFa4uG9VY0|Sengkang Hockey Pitch & Outdoor Pickleball Courts|1.3955|103.8858|p
cRyHuTcU77VZY7Er3jVf5|Sengkang Sport|1.3955|103.8858|b
d2rcbYEKj84TSo5vt69Uo|Sengkang Sport Centre - Table Tennis Area|1.3955|103.8858|t
JEBGvnHbjLScZCVrgAorv|Senja-Cashew Sport|1.3816|103.7647|bt
SMxd4ViajZyyElt7u3BqR|Senja-Cashew Tennis Centre|1.3816|103.7647|n
HOBvXHvooY9higfh69TVj|Serangoon Garden SS|1.3693|103.8693|b
3DEYLIkm07HzOjfurjKvC|Serangoon SS|1.3747|103.9021|b
L4LX2bHtLU4s7d2Np7lOm|Serangoon Swimming Complex - Table Tennis Area|1.357|103.8746|t
lKEsT2QFlC9IvEZBD4SYr|Shuqun PS|1.3469|103.7216|b
859QPd8kzWT2vhgK5xlFd|South View PS|1.3814|103.7472|b
XXjIDkenq2PJCl0K9Z0QP|St. Anthony's PS|1.3647|103.7494|b
RBC3BhHXlonpOAHS8vVYH|St. Gabriel's SS|1.3465|103.8761|b
hYycEG6ZKDzU9hPtylTnO|Swiss Cottage SS|1.3647|103.7504|b
vaQGoXpxWgK2dmKgDLRM5|Tanjong Katong PS|1.305|103.9|k
5fbrnGtsgXs2q1BWBfcrL|Tao Nan School (Primary)|1.3053|103.9116|k
9tXy1KidVs30boQrZL9UJ|Teck Ghee PS|1.3657|103.851|b
RW38EaDSaprOCrhx7JZZk|Teck Whye PS|1.3836|103.7533|b
cVrK1OtvKUrGCFJ0eQeXM|Telok Kurau PS|1.3311|103.911|k
lPVLkQadHo9kcrsVzXn0w|Unity PS|1.4028|103.7468|b
F3xRj0oJrtsATkGAjjExT|Unity SS|1.4|103.746|b
cJtCxFJQpjJFORg3zT8tM|Victoria School (Secondary)|1.3087|103.928|k
9bkrZugmsZepQ2jtTajzm|Waterway PS|1.3989|103.9186|b
Nyj8pYIPzftWajtf8Kh7b|Wellington PS|1.4517|103.8225|bp
uXCwxqmmAXco2c7k7tnPl|West Spring SS|1.3878|103.7601|v
OnP973cyRwtiEV383oTO5|West View PS|1.3837|103.7602|b
QT8qwI8IX05TghAKm2cL1|Westwood SS|1.3537|103.7018|b
US6TJ1M2qrDBEIXuEBbrT|Whitley SS|1.3551|103.8426|b
Qulnp10Fos2i45rlgrA5b|Woodgrove PS|1.4327|103.7902|b
63t5cBZesyT4pcqA2A4Cc|Woodlands PS|1.4366|103.7918|v
ZYCSb8V69HUhNJeDKsEJf|Woodlands SS|1.4391|103.7746|b
OzrxvbMIJ0qQEw9h0suQT|Woodlands Sport|1.4341|103.7799|bt
IRzXPAeprtFuFudllhREU|Xinghua PS|1.358|103.8902|b
pzyejUY2TnI3owsynBQYK|Xingnan PS|1.3425|103.688|p
UkhnVOqtnuXgxhrU9osWK|Yangzheng PS|1.349|103.8685|p
2WrvLIqNbrSAwb6f2QMkd|Yew Tee PS|1.3968|103.751|b
rhK3pSR5ifFrB2AVCMOeK|Yio Chu Kang PS|1.3779|103.8856|b
nMIUcV8GPzzfSkcxPCrIN|Yio Chu Kang SS|1.378|103.8421|b
pYMh2B4kDjs6JEE5SoxbJ|Yio Chu Kang Sport|1.3823|103.8458|bt
6TDdHvql0H4bq2rHHreuV|Yio Chu Kang Squash Centre|1.3823|103.8458|s
xy4lmaxxh1yZQwO9bJ9zP|Yio Chu Kang Tennis Centre|1.3823|103.8458|n
ojB243CSdOOmCDy6JZlae|Yishun PS|1.434|103.8341|b
nm8H0TYFkiiOWvx5YqZB8|Yishun SS|1.4281|103.8288|b
gwkeAKobIqSCOXA6OgULY|Yishun Sport|1.412|103.8312|btp
P2fLTWSMzdMj3ZI2V1wVy|Yishun Town SS|1.4323|103.8381|b
4tgYHop0DWaE13MTyljP6|Yu Neng PS|1.334|103.932|v
vW0Nt7VfFelL2kKdKIx2p|Yuan Ching SS|1.342|103.7209|b
sKQu9UyewFBDNeWqqJlil|Yuhua PS|1.3429|103.7409|b
G23SjWbjouYpJcM348ftC|Yuhua SS|1.3472|103.7227|v
OzvJb0FUH0Knj2NJotTyL|Yuying SS|1.3571|103.8902|v
NjpJyWVdpfbjwLulgwBcX|Zhenghua SS|1.3884|103.7655|v
hk36GXwN2zUdZuB8Ylxt5|Zhonghua PS|1.3603|103.8697|b
8xQCe0Lzl4RXK40l4ZLU7|Zhonghua SS|1.3484|103.8694|b
oEHaWH3Lo8EtPPKG0QugG|Zhonghua SS Sheltered Court|1.3484|103.8694|k`.split('\n').map(l => {
    const [id, short, lat, lng, tags] = l.split('|'), name = short.replace(/\bPS\b/, 'Primary School').replace(/\bSS\b/, 'Secondary School').replace(/(School| Sport)$/, '$1 Hall');
    return { id, name, lat: +lat, lng: +lng, tags, school: /School|College/.test(name), key: name.toLowerCase().replace(/[^a-z0-9]+/g, ' ') };
  });
  const byId = new Map(HALLS.map(h => [h.id, h]));
  const load = () => { let v = {}; try { v = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} return { sport: SPORTS[v.sport] ? v.sport : 'b', fav: Array.isArray(v.fav) ? v.fav.filter(x => byId.has(x)) : [], book: Array.isArray(v.book) ? v.book.filter(b => b && b.id && /^\d{4}-\d\d-\d\d$/.test(b.day)) : [] }; };
  let S = load(), tab = 'find', day = 0, kind = 'all', q = '', me = null, more = false, form = null, asked = null, msg = '';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dayAt = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const say = (d, o) => d.toLocaleDateString('en-GB', o).replace(',', ''), long = s => say(new Date(s + 'T12:00'), { weekday: 'short', day: 'numeric', month: 'short' });
  const clock = t => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h % 24 < 12 ? ' am' : ' pm'); };
  const plus = (t, n) => { const [h, m] = t.split(':').map(Number), x = Math.min(24, h + n); return String(x % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
  const km = h => { const r = Math.PI / 180, a = Math.sin((h.lat - me.lat) * r / 2) ** 2 + Math.cos(me.lat * r) * Math.cos(h.lat * r) * Math.sin((h.lng - me.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
  const daySearch = () => SITE + SPORTS[S.sport][1] + '/search?date=' + iso(dayAt(day)), hallPage = (h, s = S.sport) => SITE + SPORTS[s][1] + '/venues/' + h.id + '/timeslots?entry=venue_list';
  const svg = d => `<svg class="ct-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = { out: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'), heart: svg('<path d="M12 20S4 15 4 9.500A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.500C20 15 12 20 12 20z"/>'), pin: svg('<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>'), find: svg('<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>') };

  /* ---------- find a court ---------- */
  function list() {
    const words = q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
    const l = HALLS.filter(h => h.tags.includes(S.sport) && (kind === 'all' || kind === 'fav' && S.fav.includes(h.id) || kind === 'school' && h.school || kind === 'sport' && !h.school) && words.every(w => h.key.includes(w)));
    return l.sort((a, b) => (S.fav.includes(b.id) - S.fav.includes(a.id)) || (me ? km(a) - km(b) : a.name.localeCompare(b.name)));
  }
  function rows() {
    const l = list(), n = more || q ? l.length : 8;
    if (!l.length) return `<p class="ct-none">${kind === 'fav' && !q ? 'No saved halls yet. Press the heart beside a hall to keep it here.' : 'No hall found. Try another name.'}</p>`;
    return `<ul class="ct-halls">${l.slice(0, n).map(h => `<li><button type="button" class="ct-fav" data-ct="fav" data-v="${h.id}" aria-pressed="${S.fav.includes(h.id)}" aria-label="Save ${esc(h.name)}">${I.heart}</button>
      <span><b>${esc(h.name)}</b><small>${me ? (km(h) < 10 ? km(h).toFixed(1) : Math.round(km(h))) + ' km away' : h.school ? 'School' : 'Sport centre'}</small></span>
      <button type="button" class="ct-ib" data-ct="map" data-v="${h.id}" aria-label="Directions to ${esc(h.name)}" title="Directions">${I.pin}</button>
      <a class="btn alt" target="_blank" rel="noopener noreferrer" href="${hallPage(h)}" data-ct="hall" data-v="${h.id}">See slots</a></li>`).join('')}</ul>${l.length > n ? `<button type="button" class="btn alt ct-more" data-ct="more">Show all ${l.length}</button>` : ''}`;
  }
  const drawRows = () => { const b = $('ct-rows'); if (b) b.innerHTML = rows(); };
  function find() {
    const d = dayAt(day), name = SPORTS[S.sport][0];
    return `<div class="ct-sports" role="group" aria-label="Sport">${Object.entries(SPORTS).map(([k, [n]]) => `<button type="button" data-ct="sport" data-v="${k}" aria-pressed="${k === S.sport}">${n}</button>`).join('')}</div>
      <section class="ct-now"><h3>Free on which day?</h3>
        <div class="ct-days" role="group" aria-label="Day">${Array.from({ length: DAYS }, (_, i) => { const x = dayAt(i); return `<button type="button" data-ct="day" data-v="${i}" aria-pressed="${i === day}"><small>${i ? say(x, { weekday: 'short' }) : 'Today'}</small><b>${x.getDate()}</b><small>${say(x, { month: 'short' })}</small></button>`; }).join('')}</div>
        <a class="btn ct-go" id="ct-go" target="_blank" rel="noopener noreferrer" href="${daySearch()}" data-ct="go">See free courts, ${day ? long(iso(d)) : 'today'} ${I.out}</a>
        ${PA[S.sport] ? `<a class="btn alt ct-pa" target="_blank" rel="noopener noreferrer" href="${paLink(S.sport)}">Also at community clubs (OnePA) ${I.out}</a>` : ''}
        <p class="ct-say">ActiveSG and OnePA do not let other sites check their courts, so the free ones open on their own sites. No login needed to look.</p></section>
      <section><div class="ct-h"><h3>One hall</h3><button type="button" class="btn alt" data-ct="near">${I.pin} ${me ? 'Nearest first' : 'Near me'}</button></div>
        <label class="ct-find">${I.find}<input id="ct-q" type="search" placeholder="Hall name, like Bishan" aria-label="Find a hall" autocomplete="off" value="${esc(q)}"></label>
        <div class="project-strip" role="group" aria-label="Kind of hall">${Object.entries(KINDS).map(([k, n]) => `<button type="button" class="chip${k === kind ? ' on' : ''}" data-ct="kind" data-v="${k}" aria-pressed="${k === kind}">${n}</button>`).join('')}</div>
        <p id="ct-msg" class="ct-say" role="status">${esc(msg)}</p><div id="ct-rows">${rows()}</div></section>`;
  }

  /* ---------- your bookings ---------- */
  const hallOf = b => byId.get(b.hall), title = b => (SPORTS[b.sport] || SPORTS.b)[0] + ' at ' + (hallOf(b)?.name || b.place), endOf = b => new Date(b.day + 'T' + b.time).getTime() + b.hours * 36e5;
  const inDays = s => { const n = Math.round((new Date(s + 'T12:00') - dayAt(0)) / 864e5); return n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days'; };
  const words = b => `${title(b)}\n${long(b.day)}, ${clock(b.time)} to ${clock(plus(b.time, b.hours))}${b.court ? '\nCourt ' + b.court : ''}${hallOf(b) ? `\nMap: https://www.google.com/maps/search/?api=1&query=${hallOf(b).lat},${hallOf(b).lng}` : ''}`;
  function card(b, old) {
    const d = new Date(b.day + 'T12:00');
    return `<li class="ct-book${old ? ' old' : ''}"><div class="ct-date"><small>${say(d, { weekday: 'short' })}</small><b>${d.getDate()}</b><small>${say(d, { month: 'short' })}</small></div>
      <div class="ct-what">${old ? '' : `<small class="ct-in">${inDays(b.day)}</small>`}<b>${esc(title(b))}</b><span>${clock(b.time)} to ${clock(plus(b.time, b.hours))}${b.court ? ', court ' + esc(b.court) : ''}</span>
      <div class="ct-acts">${old ? '' : `${hallOf(b) ? `<button type="button" class="btn alt" data-ct="map" data-v="${b.hall}">Directions</button>` : ''}<button type="button" class="btn alt" data-ct="share" data-v="${b.id}">Share</button>${b.link ? `<a class="btn alt" target="_blank" rel="noopener noreferrer" href="${esc(b.link)}">ActiveSG</a>` : ''}<button type="button" class="btn alt" data-ct="edit" data-v="${b.id}">Edit</button>`}<button type="button" class="btn alt" data-ct="del" data-v="${b.id}">Delete</button></div></div></li>`;
  }
  function mine() {
    if (form) return editor();
    const now = Date.now(), at = b => b.day + b.time, next = S.book.filter(b => endOf(b) > now).sort((a, b) => at(a).localeCompare(at(b))), old = S.book.filter(b => endOf(b) <= now).sort((a, b) => at(b).localeCompare(at(a)));
    return `<div class="ct-h"><h3>${next.length ? 'Coming up' : 'No bookings yet'}</h3><button type="button" class="btn" data-ct="add">${I.plus} Add a booking</button></div>
      ${next.length ? '' : '<p class="ct-say">Book on ActiveSG, then add it here. You get a reminder, directions, and a message to send to your friends.</p>'}
      <p id="ct-msg" class="ct-say" role="status">${esc(msg)}</p><ul class="ct-books">${next.map(b => card(b)).join('')}</ul>
      ${old.length ? `<details class="ct-old"><summary>Played before (${old.length})</summary><ul class="ct-books">${old.slice(0, 40).map(b => card(b, true)).join('')}</ul></details>` : ''}`;
  }
  function editor() {
    const b = form, times = Array.from({ length: 16 }, (_, i) => String(i + 7).padStart(2, '0') + ':00'); if (!times.includes(b.time)) times.unshift(b.time);
    return `<form id="ct-form" class="ct-form" autocomplete="off"><h3>${S.book.some(x => x.id === b.id) ? 'Change booking' : 'Add a booking'}</h3>
      <label class="wide">Paste the booking text or link from ActiveSG <small>(optional, fills in what it can)</small><textarea id="ct-paste" rows="2" placeholder="Bishan Sport Hall, Sat 27 Dec, 7:00 pm to 8:00 pm, Court 3"></textarea></label>
      <label>Sport<select id="ct-f-sport">${Object.entries(SPORTS).map(([k, [n]]) => `<option value="${k}"${k === b.sport ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Hall<input id="ct-f-hall" list="ct-halls" required maxlength="80" placeholder="Start typing a name" value="${esc(hallOf(b)?.name || b.place || '')}"></label><datalist id="ct-halls">${HALLS.map(h => `<option value="${esc(h.name)}">`).join('')}</datalist>
      <label>Date<input id="ct-f-day" type="date" required value="${esc(b.day)}"></label>
      <label>Starts at<select id="ct-f-time">${times.map(t => `<option value="${t}"${t === b.time ? ' selected' : ''}>${clock(t)}</option>`).join('')}</select></label>
      <label>How long<select id="ct-f-hours">${[1, 2, 3].map(n => `<option value="${n}"${n === b.hours ? ' selected' : ''}>${n} hour${n > 1 ? 's' : ''}</option>`).join('')}</select></label>
      <label>Court <small>(optional)</small><input id="ct-f-court" maxlength="12" placeholder="3" value="${esc(b.court || '')}"></label>
      <p id="ct-err" class="ct-err wide" role="alert"></p><div class="row wide"><button type="submit" class="btn">Save booking</button><button type="button" class="btn alt" data-ct="cancel">Cancel</button></div></form>`;
  }
  const okLink = s => { try { const u = new URL(s); return u.protocol === 'https:' && (u.hostname === 'activesg.gov.sg' || u.hostname.endsWith('.activesg.gov.sg')) ? u.href : ''; } catch { return ''; } };
  /* reads a hall, sport, date, time, court and link out of pasted text */
  function readText(t) {
    const out = {}, low = ' ' + t.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ', bare = h => h.key.replace(/ hall$/, '').trim();
    const hall = HALLS.filter(h => low.includes(' ' + bare(h) + ' ')).sort((a, b) => b.key.length - a.key.length)[0]; if (hall) out.hall = hall;
    const sport = Object.entries(SPORTS).find(([k, [n]]) => k !== 'n' && low.includes(' ' + n.toLowerCase() + ' ')) || (low.includes(' tennis ') ? ['n'] : null); if (sport) out.sport = sport[0];
    const isoDay = t.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/), m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s*(20\d\d)?/i);
    if (isoDay) out.day = isoDay[0]; else if (m) { const mo = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase()) / 3, now = dayAt(0), y = +m[3] || now.getFullYear(), d = new Date(y, mo, +m[1], 12); if (!m[3] && now - d > 60 * 864e5) d.setFullYear(y + 1); if (d.getMonth() === mo) out.day = iso(d); }
    const ts = [...t.matchAll(/\b(\d{1,2})(?:[:.](\d\d))?\s*([ap])\.?m\b/gi)].map(x => (+x[1] % 12 + (x[3].toLowerCase() === 'p' ? 12 : 0)) + (+(x[2] || 0)) / 60);
    if (ts.length) { out.time = String(Math.floor(ts[0])).padStart(2, '0') + ':' + String(Math.round(ts[0] % 1 * 60)).padStart(2, '0'); const n = Math.round(ts[1] - ts[0]); if (n >= 1 && n <= 3) out.hours = n; }
    const c = t.match(/\bcourt\s*(?:no\.?|number|#|:)?\s*([a-z]?\d{1,2}|[a-h])\b/i); if (c) out.court = c[1].toUpperCase();
    const link = t.match(/https:\/\/[^\s"'<>]+/); if (link && okLink(link[0])) out.link = okLink(link[0]);
    return out;
  }
  const blank = o => ({ id: 'ct' + Date.now().toString(36), sport: S.sport, hall: '', place: '', day: iso(dayAt(day)), time: '19:00', hours: 1, court: '', link: '', ...o });
  const remind = (b, off) => { try { return window.courtReminder?.('court-' + b.id, off ? null : { text: title(b) + (b.court ? ', court ' + b.court : ''), day: b.day, time: b.time }); } catch { return false; } };
  function submit(e) {
    e.preventDefault(); const name = $('ct-f-hall').value.trim(), key = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), hall = HALLS.find(h => h.key.trim() === key || h.key.replace(/ hall$/, '').trim() === key), d = $('ct-f-day').value;
    if (!name) return void ($('ct-err').textContent = 'Type the hall name.'); if (!/^20\d\d-\d\d-\d\d$/.test(d)) return void ($('ct-err').textContent = 'Pick the date.');
    const b = { ...form, sport: $('ct-f-sport').value, hall: hall?.id || '', place: hall ? '' : name.slice(0, 80), day: d, time: $('ct-f-time').value, hours: +$('ct-f-hours').value, court: $('ct-f-court').value.trim().slice(0, 12) };
    S = load(); const i = S.book.findIndex(x => x.id === b.id); if (i < 0) S.book.push(b); else S.book[i] = b; save(); form = null; const set = endOf(b) > Date.now() && remind(b);
    msg = set ? 'Saved. The reminder is in Notes and on the bell.' : 'Saved.'; draw();
  }

  /* ---------- the page ---------- */
  function draw() {
    const root = $('app'); if (!root) return;
    const n = S.book.filter(b => endOf(b) > Date.now()).length, y = document.querySelector('.ct-days')?.scrollLeft || 0;
    root.innerHTML = `<div class="gm-page ct-page" id="courts"><header class="dashboard-head gm-head"><h2>Court Finder</h2></header>
      <div class="project-strip ct-tabs" role="tablist" aria-label="Court Finder"><button type="button" class="chip${tab === 'find' ? ' on' : ''}" role="tab" aria-selected="${tab === 'find'}" data-ct="tab" data-v="find">Find a court</button><button type="button" class="chip${tab === 'mine' ? ' on' : ''}" role="tab" aria-selected="${tab === 'mine'}" data-ct="tab" data-v="mine">My bookings${n ? ' (' + n + ')' : ''}</button></div>
      ${asked && tab === 'find' ? `<div class="ct-ask" role="status"><span>Did you book ${asked.hall ? esc(byId.get(asked.hall).name) : 'a court'}?</span><button type="button" class="btn" data-ct="booked">Yes, add it</button><button type="button" class="btn alt" data-ct="notbooked">No</button></div>` : ''}
      ${tab === 'find' ? find() : mine()}</div>`;
    const page = $('courts'); page.addEventListener('click', tap); page.addEventListener('input', typed); page.addEventListener('submit', submit);
    const strip = document.querySelector('.ct-days'); if (strip) { strip.scrollLeft = y; const on = strip.querySelector('[aria-pressed=true]'); if (on && (on.offsetLeft < strip.scrollLeft || on.offsetLeft + on.offsetWidth > strip.scrollLeft + strip.clientWidth)) strip.scrollLeft = on.offsetLeft - 60; }
    msg = '';
  }
  function typed(e) {
    if (e.target.id === 'ct-q') { q = e.target.value; drawRows(); }
    if (e.target.id === 'ct-paste') {
      const r = readText(e.target.value), put = (id, v) => { const f = $(id); if (v && f) f.value = v; };
      if (r.time && ![...$('ct-f-time').options].some(o => o.value === r.time)) $('ct-f-time').add(new Option(clock(r.time), r.time), 0);
      put('ct-f-sport', r.sport); put('ct-f-hall', r.hall?.name); put('ct-f-day', r.day); put('ct-f-time', r.time); put('ct-f-hours', r.hours); put('ct-f-court', r.court); if (r.link) form.link = r.link;
      const got = ['sport', 'hall', 'day', 'time', 'court', 'link'].filter(k => r[k]).length; $('ct-err').textContent = e.target.value.trim() && !got ? 'Nothing found in that text. Fill in the boxes below.' : '';
    }
  }
  function near() {
    if (me) { me = null; draw(); return; }
    const m = $('ct-msg'); if (!navigator.geolocation) { m.textContent = 'This browser cannot give your location.'; return; } m.textContent = 'Finding you…';
    navigator.geolocation.getCurrentPosition(p => { me = { lat: p.coords.latitude, lng: p.coords.longitude }; if ($('courts')) draw(); }, () => { const x = $('ct-msg'); if (x) x.textContent = 'Location is off. Allow it for this site, or type a hall name.'; }, { timeout: 12000, maximumAge: 300000 });
  }
  function tap(e) {
    const b = e.target.closest('[data-ct]'); if (!b) return; const a = b.dataset.ct, v = b.dataset.v;
    if (a === 'go' || a === 'hall') { asked = { hall: a === 'hall' ? v : '', day: iso(dayAt(day)), at: Date.now() }; return; } // the link opens by itself
    if (a === 'tab') { tab = v; form = null; draw(); }
    else if (a === 'sport') { S.sport = v; more = false; save(); draw(); }
    else if (a === 'day') { day = +v; draw(); }
    else if (a === 'kind') { kind = v; more = false; draw(); }
    else if (a === 'more') { more = true; drawRows(); }
    else if (a === 'near') near();
    else if (a === 'fav') { S.fav = S.fav.includes(v) ? S.fav.filter(x => x !== v) : [...S.fav, v]; save(); drawRows(); document.querySelector(`[data-ct=fav][data-v="${v}"]`)?.focus({ preventScroll: true }); }
    else if (a === 'map') { const h = byId.get(v); if (window.mapGoTo) window.mapGoTo({ name: h.name, lat: h.lat, lng: h.lng }); }
    else if (a === 'booked') { form = blank({ hall: asked.hall, day: asked.day }); asked = null; tab = 'mine'; draw(); window.scrollTo(0, 0); }
    else if (a === 'notbooked') { asked = null; draw(); }
    else if (a === 'add') { form = blank(); draw(); $('ct-f-hall')?.focus(); }
    else if (a === 'cancel') { form = null; draw(); }
    else if (a === 'edit') { form = { ...S.book.find(x => x.id === v) }; draw(); window.scrollTo(0, 0); }
    else if (a === 'share') { const t = words(S.book.find(x => x.id === v)), done = () => { const m = $('ct-msg'); if (m) m.textContent = 'Copied. Paste it to your friends.'; }; if (navigator.share && matchMedia('(hover:none)').matches) navigator.share({ text: t }).catch(() => {}); else navigator.clipboard?.writeText(t).then(done, () => window.tellUser?.('Copy this', t)); }
    else if (a === 'del') { const x = S.book.find(y => y.id === v); window.showModal('Delete this booking?', `<p>${esc(title(x))}, ${long(x.day)}. This only removes it here. To cancel the court, do it on ActiveSG.</p>`, 'Delete', () => { S = load(); S.book = S.book.filter(y => y.id !== v); save(); remind(x, true); msg = 'Deleted.'; if ($('courts')) draw(); }, true); }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && asked && Date.now() - asked.at > 4000 && $('courts') && tab === 'find' && !document.querySelector('.ct-ask')) draw(); });
  addEventListener('lil-sync', e => { if (e.detail.includes(KEY)) { S = load(); if ($('courts') && !form && document.activeElement?.id !== 'ct-q') draw(); } });
  window.courtsMount = () => { S = load(); form = null; draw(); };
})();
