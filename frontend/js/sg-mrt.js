/* LockInLah — Direction Map: bus, MRT/LRT, walking, cycling and driving directions, live bus times and the rail map.
   Station positions and track shapes: LTA open data (via github.com/cheeaun/railrouter-sg). Bus routes: data.busrouter.sg (LTA). */
(function () {
  'use strict';
  const RAIL = [["BP10","Fajar",1.38455,103.7708],["BP11","Segar",1.38779,103.76959],["BP12","Jelapang",1.38668,103.76452],["BP13","Senja",1.38268,103.76238],["BP2","South View",1.38026,103.74528],["BP3","Keat Hong",1.3786,103.74903],["BP4","Teck Whye",1.37667,103.75365],["BP5","Phoenix",1.37862,103.75801],["BP7","Petir",1.37776,103.76663],["BP8","Pending",1.37618,103.77126],["BP9","Bangkit",1.38006,103.77264],["CC10-DT26","MacPherson",1.32673,103.8901],["CC11","Tai Seng",1.33487,103.88815],["CC12","Bartley",1.34244,103.88045],["CC14","Lorong Chuan",1.35149,103.86339],["CC16","Marymount",1.34861,103.83924],["CC17-TE9","Caldecott",1.33768,103.83999],["CC19-DT9","Botanic Gardens",1.32256,103.81575],["CC2","Bras Basah",1.2969,103.85055],["CC20","Farrer Road",1.31763,103.80778],["CC21","Holland Village",1.31212,103.79574],["CC23","one-north",1.29961,103.78724],["CC24","Kent Ridge",1.2933,103.78441],["CC25","Haw Par Villa",1.28265,103.78177],["CC26","Pasir Panjang",1.27618,103.79161],["CC27","Labrador Park",1.27233,103.80278],["CC28","Telok Blangah",1.27059,103.80986],["CC3","Esplanade",1.29326,103.85597],["CC30","Keppel",1.27043,103.83069],["CC31","Cantonment",1.27311,103.83703],["CC32","Prince Edward Road",1.27332,103.84741],["CC34-DT16","Bayfront",1.28253,103.85973],["CC4-DT15","Promenade",1.29385,103.86015],["CC5","Nicoll Highway",1.29967,103.8635],["CC6","Stadium",1.30295,103.87539],["CC7","Mountbatten",1.30625,103.8825],["CC8","Dakota",1.30844,103.88832],["CG2","Changi Airport",1.35734,103.98856],["DT1-BP6","Bukit Panjang",1.3783,103.76214],["DT10-TE11","Stevens",1.32019,103.82546],["DT13","Rochor",1.30395,103.85263],["DT17","Downtown",1.27919,103.85335],["DT18","Telok Ayer",1.28212,103.84874],["DT2","Cashew",1.36966,103.76448],["DT20","Fort Canning",1.29239,103.84416],["DT21","Bencoolen",1.29886,103.85037],["DT22","Jalan Besar",1.30513,103.85523],["DT23","Bendemeer",1.31358,103.86307],["DT24","Geylang Bahru",1.32161,103.87198],["DT25","Mattar",1.32697,103.88296],["DT27","Ubi",1.32976,103.89938],["DT28","Kaki Bukit",1.33502,103.90861],["DT29","Bedok North",1.33475,103.91804],["DT3","Hillview",1.36245,103.76707],["DT30","Bedok Reservoir",1.33628,103.93189],["DT31","Tampines West",1.34552,103.93856],["DT33","Tampines East",1.35608,103.95498],["DT34","Upper Changi",1.34169,103.96126],["DT35-CG1","Expo",1.33564,103.96224],["DT4","Hume",1.35434,103.76921],["DT5","Beauty World",1.34166,103.77594],["DT6","King Albert Park",1.33566,103.78416],["DT7","Sixth Avenue",1.33059,103.79722],["DT8","Tan Kah Kee",1.3257,103.80775],["EW1","Pasir Ris",1.37303,103.94925],["EW10","Kallang",1.31145,103.87134],["EW11","Lavender",1.30744,103.86303],["EW12-DT14","Bugis",1.30053,103.85609],["EW15","Tanjong Pagar",1.27657,103.84588],["EW16-NE3-TE17","Outram Park",1.28069,103.84024],["EW17","Tiong Bahru",1.28609,103.82764],["EW18","Redhill",1.28965,103.81676],["EW19","Queenstown",1.29455,103.80605],["EW2-DT32","Tampines",1.35337,103.94508],["EW20","Commonwealth",1.30244,103.79831],["EW21-CC22","Buona Vista",1.30726,103.79071],["EW22","Dover",1.31142,103.77863],["EW23","Clementi",1.3151,103.76523],["EW25","Chinese Garden",1.34247,103.73259],["EW26","Lakeside",1.3443,103.7208],["EW27","Boon Lay",1.33847,103.70578],["EW28","Pioneer",1.33757,103.69735],["EW29","Joo Koon",1.32772,103.67829],["EW3","Simei",1.34318,103.95338],["EW30","Gul Circle",1.31942,103.66042],["EW31","Tuas Crescent",1.32081,103.64957],["EW32","Tuas West Road",1.3295,103.64015],["EW33","Tuas Link",1.34043,103.63696],["EW4-CG","Tanah Merah",1.32726,103.94651],["EW5","Bedok",1.32394,103.93],["EW6","Kembangan",1.32106,103.91276],["EW7","Eunos",1.31981,103.90306],["EW8-CC9","Paya Lebar",1.31805,103.89232],["EW9","Aljunied",1.31626,103.88267],["NE1-CC29","HarbourFront",1.26539,103.8224],["NE10","Potong Pasir",1.33125,103.86909],["NE11","Woodleigh",1.3392,103.87075],["NE12-CC13","Serangoon",1.34981,103.87377],["NE13","Kovan",1.35998,103.88487],["NE14","Hougang",1.3719,103.89275],["NE15","Buangkok",1.38306,103.89305],["NE16-STC","Sengkang",1.39133,103.89529],["NE17-PTC","Punggol",1.40525,103.90235],["NE18","Punggol Coast",1.41502,103.91033],["NE4-DT19","Chinatown",1.28502,103.844],["NE5","Clarke Quay",1.28898,103.84687],["NE7-DT12","Little India",1.30657,103.8493],["NE8","Farrer Park",1.31271,103.85438],["NE9","Boon Keng",1.31982,103.86152],["NS1-EW24","Jurong East",1.33312,103.7423],["NS10","Admiralty",1.44064,103.80096],["NS11","Sembawang",1.44909,103.82006],["NS12","Canberra",1.44337,103.8295],["NS13","Yishun",1.42938,103.83503],["NS14","Khatib",1.41732,103.833],["NS15","Yio Chu Kang",1.38178,103.84497],["NS16","Ang Mo Kio",1.37005,103.84954],["NS17-CC15","Bishan",1.35146,103.84826],["NS18","Braddell",1.3406,103.84679],["NS19","Toa Payoh",1.3323,103.84733],["NS2","Bukit Batok",1.34906,103.74959],["NS20","Novena",1.32008,103.84349],["NS21-DT11","Newton",1.31296,103.83886],["NS22-TE14","Orchard",1.30322,103.83198],["NS23","Somerset",1.30033,103.8385],["NS24-NE6-CC1","Dhoby Ghaut",1.29879,103.84502],["NS25-EW13","City Hall",1.29321,103.85183],["NS26-EW14","Raffles Place",1.28441,103.85147],["NS27-CC33-TE20","Marina Bay",1.27517,103.85475],["NS28","Marina South Pier",1.27175,103.86272],["NS3","Bukit Gombak",1.35889,103.75182],["NS4-BP1","Choa Chu Kang",1.38475,103.74453],["NS5","Yew Tee",1.39746,103.7474],["NS7","Kranji",1.42522,103.76199],["NS8","Marsiling",1.43254,103.77422],["NS9-TE2","Woodlands",1.43718,103.78696],["PE1","Cove",1.39946,103.90585],["PE2","Meridian",1.39698,103.90887],["PE3","Coral Edge",1.39388,103.91264],["PE4","Riviera",1.39458,103.91613],["PE5","Kadaloor",1.3996,103.91644],["PE6","Oasis",1.40232,103.91268],["PE7","Damai",1.40528,103.90856],["PW1","Sam Kee",1.40975,103.90458],["PW2","Teck Lee",1.41271,103.90665],["PW3","Punggol Point",1.41684,103.90666],["PW4","Samudera",1.41598,103.90219],["PW5","Nibong",1.41183,103.90031],["PW6","Sumang",1.40853,103.89853],["PW7","Soo Teck",1.40539,103.89724],["SE1","Compassvale",1.39452,103.90044],["SE2","Rumbia",1.39151,103.90594],["SE3","Bakau",1.38803,103.90546],["SE4","Kangkar",1.38392,103.9022],["SE5","Ranggung",1.38403,103.89735],["SW1","Cheng Lim",1.39631,103.89371],["SW2","Farmway",1.39719,103.88917],["SW3","Kupang",1.3982,103.88124],["SW4","Thanggam",1.39743,103.87565],["SW5","Fernvale",1.39192,103.8763],["SW6","Layar",1.39211,103.88007],["SW7","Tongkang",1.38945,103.88581],["SW8","Renjong",1.38671,103.89048],["TE1","Woodlands North",1.44865,103.78552],["TE12","Napier",1.30709,103.81901],["TE13","Orchard Boulevard",1.30241,103.82401],["TE15","Great World",1.29462,103.83348],["TE16","Havelock",1.28749,103.83371],["TE18","Maxwell",1.28069,103.84401],["TE19","Shenton Way",1.27766,103.85055],["TE22","Gardens by the Bay",1.27945,103.86812],["TE23","Tanjong Rhu",1.29726,103.87345],["TE24","Katong Park",1.29783,103.88618],["TE25","Tanjong Katong",1.29932,103.89737],["TE26","Marine Parade",1.30261,103.90498],["TE27","Marine Terrace",1.30666,103.91511],["TE28","Siglap",1.31001,103.93003],["TE29","Bayshore",1.31312,103.94231],["TE3","Woodlands South",1.42715,103.7943],["TE4","Springleaf",1.39777,103.81793],["TE5","Lentor",1.38474,103.83663],["TE6","Mayflower",1.37215,103.83679],["TE7","Bright Hill",1.36345,103.83284],["TE8","Upper Thomson",1.35449,103.83282]];
  const RAIL_LINES = [[[[1.3847,103.7445],[1.3812,103.7442],[1.3807,103.7443],[1.3766,103.7535],[1.3766,103.7541],[1.377,103.7552],[1.3787,103.7585],[1.3794,103.7607],[1.3792,103.7609],[1.3778,103.7619],[1.3783,103.765],[1.3783,103.7657],[1.3756,103.7701],[1.3755,103.7705],[1.3759,103.7711],[1.3784,103.7725],[1.3814,103.7727],[1.3818,103.7722],[1.3818,103.7697],[1.382,103.7695],[1.3825,103.7693],[1.3831,103.7695],[1.3851,103.7712],[1.3861,103.7715],[1.387,103.7708],[1.3888,103.7676],[1.3888,103.7669],[1.3886,103.7662],[1.3863,103.7642],[1.3854,103.763],[1.3845,103.7624],[1.3836,103.7622],[1.3829,103.7623],[1.3787,103.7643],[1.3781,103.764],[1.3779,103.7631],[1.3778,103.7619],[1.3792,103.7611],[1.3795,103.7604],[1.3786,103.7579],[1.3771,103.7555],[1.3767,103.754],[1.3767,103.7534],[1.3809,103.7442],[1.3848,103.7446]]],[[[1.2928,103.8612],[1.2961,103.8609],[1.2972,103.861],[1.2984,103.8615],[1.2993,103.8626],[1.2999,103.864],[1.3014,103.8697],[1.3023,103.8742],[1.3075,103.8853],[1.3091,103.8908],[1.3097,103.8916],[1.3104,103.8918],[1.3178,103.8925],[1.3266,103.8903],[1.3344,103.8887],[1.3376,103.8872],[1.3393,103.886],[1.3403,103.8848],[1.3414,103.8829],[1.3429,103.8793],[1.3438,103.8777],[1.3446,103.8765],[1.3457,103.8757],[1.35,103.8739],[1.3519,103.8686],[1.3519,103.8674],[1.3513,103.863],[1.3497,103.8591],[1.3495,103.8574],[1.352,103.8462],[1.3531,103.8428],[1.3532,103.8419],[1.3529,103.8411],[1.3522,103.8404],[1.3512,103.84],[1.3449,103.839],[1.3434,103.839],[1.341,103.8395],[1.3371,103.8396],[1.3352,103.8392],[1.3342,103.8386],[1.3338,103.8378],[1.3335,103.8366],[1.3337,103.8278],[1.3336,103.8242],[1.333,103.8219],[1.3318,103.8195],[1.3309,103.8184],[1.3299,103.8178],[1.3241,103.8169],[1.3201,103.8134],[1.3195,103.8121],[1.3193,103.8103],[1.319,103.8094],[1.316,103.8061],[1.3152,103.8048],[1.3149,103.8039],[1.3146,103.8007],[1.3136,103.7986],[1.3103,103.7935],[1.307,103.7908],[1.3014,103.7885],[1.2981,103.786],[1.2969,103.7853],[1.2949,103.7845],[1.2924,103.7843],[1.2917,103.7841],[1.2892,103.7819],[1.288,103.7812],[1.2857,103.7809],[1.2834,103.7813],[1.2793,103.7838],[1.2785,103.7848],[1.2728,103.8011],[1.2721,103.8047],[1.271,103.8077],[1.2702,103.8117],[1.2671,103.8172],[1.2658,103.8188],[1.2654,103.8199],[1.2654,103.8236],[1.2655,103.825],[1.2658,103.8258],[1.2714,103.8318],[1.2727,103.8339],[1.273,103.8377],[1.2727,103.8411],[1.2728,103.8452],[1.273,103.8466],[1.2742,103.8503],[1.2738,103.8525],[1.2742,103.8538],[1.2752,103.8549],[1.2831,103.8598],[1.2854,103.861],[1.287,103.8613],[1.29,103.8611],[1.2927,103.8611]],[[1.2928,103.8612],[1.2919,103.8609],[1.2915,103.8606],[1.2913,103.8597],[1.2915,103.8586],[1.2933,103.8556],[1.2975,103.8495],[1.2992,103.8452]]],[[[1.3783,103.7622],[1.3721,103.7629],[1.3689,103.765],[1.3643,103.7673],[1.3636,103.7674],[1.3625,103.7671],[1.3612,103.767],[1.3579,103.7674],[1.3539,103.7692],[1.3491,103.7701],[1.3464,103.7719],[1.3442,103.7753],[1.3408,103.7761],[1.3386,103.7775],[1.3372,103.7806],[1.3306,103.7974],[1.3289,103.8027],[1.3244,103.8094],[1.3233,103.8116],[1.3228,103.8137],[1.3224,103.8179],[1.3218,103.8203],[1.3184,103.831],[1.317,103.8347],[1.3166,103.8354],[1.3132,103.8384],[1.309,103.8462],[1.3051,103.851],[1.3032,103.8537],[1.3018,103.8547],[1.3003,103.8563],[1.2981,103.858],[1.2956,103.8605],[1.2941,103.861],[1.2918,103.8611],[1.2859,103.8611],[1.2843,103.8606],[1.2806,103.8584],[1.2791,103.8571],[1.2785,103.8559],[1.2785,103.8547],[1.2792,103.8533],[1.281,103.8507],[1.285,103.8441],[1.2864,103.8426],[1.2871,103.8422],[1.2881,103.8419],[1.2893,103.8422],[1.2929,103.8446],[1.2976,103.8493],[1.3032,103.8539],[1.3089,103.8578],[1.313,103.8616],[1.314,103.8635],[1.3145,103.8642],[1.3179,103.8662],[1.3218,103.8723],[1.3244,103.8776],[1.3273,103.88],[1.3275,103.8807],[1.3275,103.8813],[1.3261,103.8849],[1.3258,103.8874],[1.3258,103.8885],[1.3279,103.8944],[1.3305,103.9003],[1.3315,103.9021],[1.3334,103.9041],[1.3341,103.9055],[1.3353,103.9098],[1.3365,103.9131],[1.3362,103.9144],[1.334,103.9197],[1.3338,103.9213],[1.334,103.9222],[1.3354,103.9258],[1.3364,103.9298],[1.3366,103.9346],[1.337,103.9369],[1.3375,103.9386],[1.3382,103.9394],[1.3394,103.9397],[1.3415,103.9394],[1.3448,103.9385],[1.3499,103.9382],[1.3507,103.9383],[1.3555,103.9433],[1.3564,103.9445],[1.3567,103.9452],[1.3567,103.9497],[1.3562,103.953],[1.3561,103.9555],[1.3564,103.9572],[1.3571,103.9591],[1.3573,103.9602],[1.3568,103.9616],[1.3556,103.9627],[1.3548,103.9632],[1.3531,103.9636],[1.3519,103.9638],[1.3506,103.9638],[1.3477,103.9631],[1.3388,103.9604],[1.3379,103.9603],[1.337,103.9605],[1.3356,103.9622]]],[[[1.373,103.9493],[1.3678,103.9478],[1.3638,103.9457],[1.3616,103.9448],[1.3577,103.9436],[1.3562,103.9436],[1.3555,103.9437],[1.3545,103.9442],[1.3427,103.9539],[1.34,103.9557],[1.3369,103.9565],[1.3351,103.9565],[1.3329,103.9559],[1.3313,103.9545],[1.3305,103.9535],[1.3285,103.95],[1.3267,103.9455],[1.3254,103.941],[1.3231,103.9248],[1.3213,103.9193],[1.3214,103.9155],[1.3199,103.9079],[1.32,103.905],[1.3195,103.9015],[1.3184,103.8958],[1.3177,103.8904],[1.3156,103.8781],[1.315,103.8768],[1.3107,103.8702],[1.3092,103.8652],[1.3003,103.8561],[1.2954,103.8516],[1.2949,103.8516],[1.294,103.852],[1.2923,103.8534],[1.2912,103.8538],[1.2905,103.8536],[1.2865,103.8517],[1.2826,103.8513],[1.2771,103.8478],[1.2768,103.8471],[1.2765,103.8455],[1.2766,103.8436],[1.2768,103.843],[1.2776,103.8423],[1.2808,103.8401],[1.2837,103.8355],[1.2861,103.8331],[1.2862,103.8269],[1.2866,103.825],[1.2885,103.8223],[1.2889,103.8183],[1.2903,103.8152],[1.2912,103.8099],[1.2916,103.8088],[1.2934,103.8068],[1.297,103.8044],[1.3059,103.7943],[1.3066,103.7933],[1.307,103.7922],[1.3079,103.7844],[1.312,103.7775],[1.3124,103.7765],[1.3125,103.7754],[1.3118,103.7693],[1.3119,103.7683],[1.3124,103.7672],[1.313,103.7664],[1.3139,103.7657],[1.317,103.7644],[1.321,103.7616],[1.325,103.7598],[1.3259,103.7591],[1.3266,103.7577],[1.3273,103.7548],[1.3281,103.7522],[1.3285,103.7487],[1.3309,103.7437],[1.3318,103.7428],[1.3361,103.7404],[1.3369,103.7398],[1.3431,103.7315],[1.3438,103.73],[1.3441,103.7268],[1.3447,103.7241],[1.3446,103.7227],[1.3438,103.7193],[1.3431,103.7171],[1.3406,103.7103],[1.3389,103.7068],[1.3378,103.7037],[1.3376,103.7024],[1.3375,103.6956],[1.3371,103.6938],[1.3364,103.6926],[1.3348,103.6913],[1.3313,103.6887],[1.329,103.6876],[1.3281,103.6867],[1.3277,103.6852],[1.3277,103.6761],[1.3273,103.67],[1.3271,103.6685],[1.3267,103.6667],[1.3259,103.6657],[1.3224,103.6632],[1.3188,103.6599],[1.3161,103.6572],[1.3158,103.6558],[1.3159,103.6547],[1.3161,103.6543],[1.3335,103.6358],[1.3345,103.6353],[1.3358,103.6352],[1.3401,103.6366]],[[1.3271,103.9466],[1.3285,103.95],[1.331,103.9553],[1.332,103.9591],[1.333,103.9605],[1.3409,103.9658],[1.3416,103.9668],[1.3434,103.9707],[1.3442,103.9717],[1.3453,103.9726],[1.347,103.9736],[1.3491,103.9746],[1.3575,103.9779],[1.3587,103.979],[1.3593,103.9805],[1.3594,103.9829],[1.3573,103.9886]]],[[[1.2655,103.8225],[1.2656,103.8241],[1.2659,103.825],[1.2679,103.8273],[1.2725,103.8319],[1.2763,103.8353],[1.2802,103.8398],[1.2847,103.8438],[1.2882,103.8462],[1.2899,103.847],[1.2914,103.8471],[1.2928,103.8466],[1.2965,103.8446],[1.297,103.8445],[1.2983,103.8448],[1.3077,103.85],[1.3127,103.8544],[1.3189,103.8609],[1.3278,103.868],[1.3297,103.8687],[1.3358,103.8703],[1.3396,103.8708],[1.3444,103.8708],[1.3484,103.8726],[1.3499,103.8738],[1.3639,103.889],[1.3662,103.8912],[1.3673,103.892],[1.3685,103.8925],[1.3696,103.8927],[1.3831,103.8931],[1.385,103.8932],[1.3904,103.8949],[1.396,103.8973],[1.4075,103.9035],[1.4089,103.904],[1.4113,103.9045],[1.4123,103.9049],[1.413,103.9055],[1.4138,103.9066],[1.415,103.9103]]],[[[1.3331,103.7422],[1.3357,103.7409],[1.3368,103.7408],[1.3377,103.7411],[1.3515,103.7514],[1.3528,103.7519],[1.3642,103.7515],[1.3663,103.7513],[1.3675,103.7505],[1.3713,103.7463],[1.3727,103.7451],[1.3748,103.7441],[1.3776,103.7435],[1.3833,103.7443],[1.3894,103.7441],[1.3907,103.7442],[1.3924,103.7448],[1.3958,103.7469],[1.4039,103.7492],[1.4062,103.7497],[1.4081,103.7497],[1.4169,103.7482],[1.4186,103.7484],[1.4202,103.7492],[1.4212,103.7502],[1.4219,103.7516],[1.4233,103.7579],[1.4242,103.7604],[1.4275,103.7651],[1.4307,103.7673],[1.4314,103.7681],[1.4319,103.7691],[1.4326,103.7724],[1.4325,103.7778],[1.4327,103.7792],[1.4333,103.7805],[1.4356,103.7832],[1.4363,103.7844],[1.4386,103.7912],[1.4392,103.7974],[1.442,103.8039],[1.443,103.8058],[1.446,103.809],[1.447,103.8108],[1.4495,103.8214],[1.4495,103.8231],[1.449,103.8247],[1.4482,103.8259],[1.4464,103.8277],[1.4382,103.8327],[1.4355,103.8342],[1.4312,103.8351],[1.4207,103.8346],[1.4136,103.8312],[1.4104,103.8293],[1.4077,103.829],[1.4054,103.8281],[1.4042,103.8278],[1.4024,103.8278],[1.4006,103.8282],[1.3985,103.8291],[1.3967,103.8307],[1.391,103.8397],[1.3895,103.8411],[1.3833,103.8438],[1.3799,103.8468],[1.3788,103.8475],[1.3775,103.8479],[1.3719,103.8487],[1.3639,103.8529],[1.3626,103.8533],[1.3611,103.853],[1.3584,103.8518],[1.3561,103.8501],[1.3539,103.8489],[1.3463,103.8472],[1.3436,103.8469],[1.3401,103.8468],[1.3342,103.8473],[1.3304,103.8479],[1.3247,103.8462],[1.3219,103.8449],[1.3181,103.842],[1.3153,103.8409],[1.3143,103.8403],[1.3129,103.8387],[1.3103,103.8351],[1.309,103.8338],[1.3049,103.8321],[1.3044,103.832],[1.3031,103.8323],[1.3014,103.8331],[1.3007,103.834],[1.3004,103.8352],[1.3006,103.8368],[1.3005,103.8376],[1.2986,103.8456],[1.2975,103.8475],[1.2953,103.8509],[1.2925,103.8531],[1.2915,103.8536],[1.2906,103.8535],[1.286,103.8517],[1.2829,103.8515],[1.2783,103.8541],[1.2743,103.8551],[1.2734,103.8557],[1.2725,103.8566],[1.2712,103.8581],[1.2708,103.8588],[1.2706,103.86],[1.2707,103.861],[1.2717,103.8627]]],[[[1.4053,103.9024],[1.4078,103.9039],[1.408,103.9042],[1.4079,103.9046],[1.3986,103.9177],[1.398,103.9182],[1.3972,103.9181],[1.3931,103.9151],[1.3928,103.9146],[1.3929,103.9139],[1.3994,103.9058],[1.402,103.9012],[1.4026,103.901],[1.4053,103.9024]]],[[[1.4052,103.9023],[1.4027,103.9011],[1.4023,103.9004],[1.4031,103.8976],[1.4034,103.8971],[1.4039,103.8969],[1.4071,103.8979],[1.4125,103.9007],[1.415,103.9016],[1.4165,103.9028],[1.4174,103.9045],[1.4174,103.9054],[1.4166,103.9071],[1.4161,103.9075],[1.4154,103.9078],[1.4141,103.9073],[1.4052,103.9024]]],[[[1.3913,103.8953],[1.3934,103.8961],[1.3948,103.8968],[1.3952,103.8972],[1.3952,103.8978],[1.3945,103.9005],[1.3929,103.9043],[1.3921,103.9054],[1.3911,103.9063],[1.3904,103.9067],[1.3897,103.9067],[1.389,103.9062],[1.3863,103.9036],[1.3835,103.902],[1.3818,103.9015],[1.3814,103.9009],[1.3821,103.8996],[1.386,103.8955],[1.3869,103.8941],[1.3876,103.8941],[1.3913,103.8953]]],[[[1.3913,103.8953],[1.3948,103.8966],[1.3954,103.8966],[1.3957,103.896],[1.3968,103.892],[1.3974,103.8875],[1.3986,103.877],[1.3986,103.8761],[1.3983,103.8758],[1.3965,103.8755],[1.3945,103.8759],[1.3928,103.8758],[1.3919,103.8762],[1.3913,103.877],[1.3921,103.8796],[1.3919,103.8814],[1.3911,103.8832],[1.387,103.8897],[1.3866,103.8915],[1.3867,103.8932],[1.3869,103.8938],[1.3913,103.8953]]],[[[1.4485,103.7858],[1.4428,103.7888],[1.4418,103.7891],[1.4406,103.789],[1.439,103.7882],[1.438,103.7879],[1.4344,103.7883],[1.4317,103.788],[1.4306,103.7883],[1.4298,103.7887],[1.4288,103.79],[1.4271,103.7945],[1.4266,103.7956],[1.4259,103.7963],[1.4182,103.802],[1.4155,103.8049],[1.4133,103.8066],[1.4126,103.807],[1.4108,103.8073],[1.4084,103.8082],[1.4071,103.8088],[1.4054,103.8099],[1.4034,103.8114],[1.4029,103.8121],[1.4025,103.8132],[1.4022,103.8154],[1.4014,103.8167],[1.4005,103.8173],[1.3966,103.8187],[1.3957,103.8193],[1.3922,103.8232],[1.3861,103.8354],[1.3838,103.8377],[1.3805,103.8397],[1.3794,103.8399],[1.3765,103.8395],[1.3757,103.839],[1.3745,103.8378],[1.3737,103.8373],[1.3659,103.8356],[1.3647,103.8346],[1.3604,103.8297],[1.3592,103.829],[1.3583,103.8288],[1.3573,103.8291],[1.356,103.8304],[1.3543,103.8333],[1.3526,103.8352],[1.3507,103.8361],[1.3489,103.8374],[1.3476,103.8381],[1.3449,103.839],[1.3405,103.8394],[1.3384,103.8402],[1.3315,103.8403],[1.3303,103.8397],[1.3296,103.8387],[1.3266,103.8292],[1.3258,103.8278],[1.3233,103.8264],[1.3215,103.8256],[1.3205,103.8255],[1.3183,103.8257],[1.3171,103.8254],[1.3136,103.823],[1.3117,103.822],[1.3097,103.8195],[1.308,103.8189],[1.3059,103.8189],[1.3046,103.8191],[1.3035,103.8198],[1.3027,103.8209],[1.3023,103.8224],[1.3028,103.8249],[1.3031,103.8258],[1.3045,103.8276],[1.3047,103.8291],[1.304,103.8305],[1.3005,103.8336],[1.2992,103.834],[1.296,103.8334],[1.2932,103.8339],[1.2903,103.8337],[1.2866,103.8337],[1.2854,103.834],[1.284,103.8353],[1.2803,103.8416],[1.2802,103.8427],[1.2807,103.8452],[1.2805,103.8464],[1.2793,103.8479],[1.2729,103.8583],[1.2725,103.8594],[1.2726,103.8606],[1.2732,103.8618],[1.2761,103.8658],[1.282,103.8698],[1.2845,103.8711],[1.2857,103.8712],[1.2868,103.871],[1.2921,103.8685],[1.294,103.8679],[1.2958,103.8679],[1.2963,103.8682],[1.2968,103.8688],[1.2971,103.8701],[1.2972,103.8742],[1.2969,103.8765],[1.298,103.884],[1.2978,103.8873],[1.2971,103.8906],[1.2972,103.8915],[1.2981,103.8944],[1.2989,103.8962],[1.2995,103.899],[1.3006,103.901],[1.301,103.9026],[1.3043,103.9074],[1.3057,103.9104],[1.3073,103.9171],[1.3095,103.9285],[1.3104,103.9313],[1.3104,103.9341],[1.3113,103.9362],[1.3132,103.9423]]]];
  const LINES = {
    NS: { key: 'NSL', name: 'North South Line', color: '#d42e12', peak: 3, off: 5 },
    EW: { key: 'EWL', name: 'East West Line', color: '#009645', peak: 3, off: 5 },
    CG: { key: 'EWL', name: 'Changi Airport Branch', color: '#009645', peak: 7, off: 9 },
    NE: { key: 'NEL', name: 'North East Line', color: '#9900aa', peak: 3, off: 5 },
    CC: { key: 'CCL', name: 'Circle Line', color: '#fa9e0d', peak: 3, off: 6 },
    DT: { key: 'DTL', name: 'Downtown Line', color: '#005ec4', peak: 3, off: 5 },
    TE: { key: 'TEL', name: 'Thomson-East Coast Line', color: '#9d5b25', peak: 4, off: 6 },
    BP: { key: 'BPLRT', name: 'Bukit Panjang LRT', color: '#748477', peak: 4, off: 6 },
    SW: { key: 'SKLRT', name: 'Sengkang LRT (West Loop)', color: '#748477', peak: 4, off: 6 },
    SE: { key: 'SKLRT', name: 'Sengkang LRT (East Loop)', color: '#748477', peak: 4, off: 6 },
    PW: { key: 'PGLRT', name: 'Punggol LRT (West Loop)', color: '#748477', peak: 4, off: 6 },
    PE: { key: 'PGLRT', name: 'Punggol LRT (East Loop)', color: '#748477', peak: 4, off: 6 }
  };
  const ST = RAIL.map(([code, name, lat, lng]) => ({ id: code, codes: code.split('-').filter(c => /\d/.test(c)), name, lat, lng }));
  const byCode = new Map();
  ST.forEach(s => s.codes.forEach(c => byCode.set(c, s)));
  window.mrtGeo = c => { const s = byCode.get(c); return s ? [s.lat, s.lng] : null; }; // for the Classic map's Nearby list
  const run = (p, a, b) => { const out = []; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) { const s = byCode.get(p + i); if (s) out.push(s); } return out; };
  const SK = byCode.get('NE16'), PG = byCode.get('NE17'), BPJ = byCode.get('DT1');
  const RAIL_SEQ = [
    ['NS', run('NS', 1, 28)], ['EW', run('EW', 33, 1)], ['CG', [byCode.get('EW4'), ...run('CG', 1, 2)]], ['NE', run('NE', 1, 18)],
    ['CC', [...run('CC', 1, 34), byCode.get('CC4')]], ['CC', [...run('CC', 20, 34), ...run('CC', 4, 19)]], ['DT', run('DT', 1, 35)], ['TE', run('TE', 1, 29)],
    ['BP', [...run('BP', 1, 13), BPJ]], ['SW', [SK, ...run('SW', 1, 8), SK]], ['SE', [SK, ...run('SE', 1, 5), SK]],
    ['PW', [PG, ...run('PW', 1, 7), PG]], ['PE', [PG, ...run('PE', 1, 7), PG]]
  ];

  /* ---------- small helpers ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const metres = (a, b, c, d) => { const x = (d - b) * 111320 * Math.cos((a + c) * Math.PI / 360), y = (c - a) * 110574; return Math.hypot(x, y); };
  const dist = m => m < 950 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1) + ' km';
  const mins = m => { m = Math.max(1, Math.round(m)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60 ? m % 60 + ' min' : ''); };
  const clock = plus => new Date(Date.now() + plus * 60000).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Singapore' });
  const sgHour = () => { const d = new Date(Date.now() + 8 * 3600000); return d.getUTCHours() + d.getUTCMinutes() / 60; };
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full */ } } };
  const I = {
    back: '<path d="M15 5l-7 7 7 7"/>', dir: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/>', near: '<path d="M21 3L3 10.5l7.5 3L13.5 21z"/>',
    heart: '<path d="M12 20S4 15 4 9a4.2 4.2 0 0 1 8-1.800A4.2 4.2 0 0 1 20 9c0 6-8 11-8 11z"/>', map: '<path d="M9 4L3 6.500v13.500L9 17.500l6 2.5 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20"/>', swap: '<path d="M8 20V5M4.5 8.500L8 5l3.5 3.500M16 4v15M12.5 15.500L16 19l3.5-3.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', gps: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', bus: '<rect x="4.5" y="4" width="15" height="13.5" rx="3"/><path d="M4.5 11.500h15M7.5 17.500V20M16.5 17.500V20M8 14.500h.01M16 14.500h.01"/>',
    train: '<rect x="5.5" y="3.5" width="13" height="13.5" rx="3.5"/><path d="M5.5 10.500h13M8.5 17l-2 3.500M15.5 17l2 3.500M9 13.800h.01M15 13.800h.01"/>', walk: '<circle cx="13" cy="4" r="1.6"/><path d="M9 21l2.5-6.500L9 12l1-5 3.5 1 1.5 3 3 1M14 21l-1-4.5-1.8-2M10 7L7 9.500V13"/>', bike: '<circle cx="6" cy="16.5" r="3.5"/><circle cx="18" cy="16.5" r="3.5"/><path d="M6 16.500l3.5-7h6L18 16.500M9.5 9.500l3.5 7M14 6h2l1 3.5"/>',
    car: '<path d="M4 16v-3.500l2-5.500a2 2 0 0 1 2-1.500h8a2 2 0 0 1 2 1.500l2 5.500V16zM4 12.500h16M6 16v2.500M18 16v2.5"/>', pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', down: '<path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 20h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.5 12h2M19.5 12h2M5.3 5.300l1.4 1.400M17.3 17.300l1.4 1.400M5.3 18.700l1.4-1.400M17.3 6.700l1.4-1.4"/>', next: '<path d="M9 5l7 7-7 7"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>'
  };
  const ic = (n, fill) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
  const badge = c => { const l = LINES[c.replace(/\d.*/, '')]; return `<span class="dm-code" style="background:${l?.color || '#748477'}">${esc(c)}</span>`; };
  const badges = s => s.codes.map(badge).join('');

  /* ---------- state ---------- */
  const SAVED_KEY = 'amlq-dir-saved', RECENT_KEY = 'amlq-dir-recent';
  const S = { tab: 'dir', from: null, to: null, mode: 'transit', field: '', q: '', hits: [], trips: null, trip: null, road: null, busy: false, err: '', netErr: false, me: null, stop: null, svc: null, arr: null, arrErr: '', near: null, find: '', st: null, theme: '', z: 1, x: 0, y: 0, token: 0, pick: '' };
  const saved = () => { const v = store.get(SAVED_KEY, null) || {}; return { stops: v.stops || store.get('amlq-bus-favs', []), buses: v.buses || [], routes: v.routes || [] }; };
  const save = v => store.set(SAVED_KEY, v);
  let root = null, map = null, layer = null, pins = null, meDot = null, timer = 0;

  /* ---------- data: stops and services, kept for a week so the page also works offline ---------- */
  let NET = null, netWait = null, SHAPES = null;
  async function cached(url) {
    let box = null, hit = null;
    try { box = await caches.open('lockinlah-direction-map-v1'); hit = await box.match(url); } catch { /* private window */ }
    if (hit && Date.now() - Number(hit.headers.get('x-saved') || 0) < 7 * 864e5) return hit.json();
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error('Bus data is not available right now.');
      const text = await r.text();
      if (box) await box.put(url, new Response(text, { headers: { 'content-type': 'application/json', 'x-saved': String(Date.now()) } })).catch(() => {});
      return JSON.parse(text);
    } catch (e) { if (hit) return hit.json(); throw e; }
  }
  const shapes = async () => SHAPES || (SHAPES = await cached('https://data.busrouter.sg/v1/routes.min.json'));
  function loadNet() {
    if (NET) return Promise.resolve(NET);
    if (netWait) return netWait;
    netWait = (async () => {
      const [stops, svcs] = await Promise.all([cached('https://data.busrouter.sg/v1/stops.min.json'), cached('https://data.busrouter.sg/v1/services.min.json')]);
      try { localStorage.removeItem('amlq-bus-stops-v1'); } catch { /* old copy */ }
      const nodes = [], idx = new Map();
      for (const [code, [lng, lat, name, road]] of Object.entries(stops)) { idx.set(code, nodes.length); nodes.push({ i: nodes.length, kind: 'stop', code, name, road, lat, lng }); }
      for (const s of ST) { idx.set(s.id, nodes.length); nodes.push({ i: nodes.length, kind: 'mrt', code: s.id, name: s.name, road: '', lat: s.lat, lng: s.lng, st: s }); }
      const pats = [];
      const add = (type, line, dir, seq) => {
        const cum = [0];
        for (let k = 1; k < seq.length; k++) {
          const a = nodes[seq[k - 1]], b = nodes[seq[k]], m = metres(a.lat, a.lng, b.lat, b.lng);
          cum.push(cum[k - 1] + (type === 'bus' ? m * 1.25 / 330 + 0.35 : line.length === 2 && 'BPSWSEPWPE'.includes(line) ? m * 1.15 / 480 + 0.5 : m * 1.1 / 850 + 0.75));
        }
        pats.push({ type, line, dir, seq, cum });
      };
      for (const [no, s] of Object.entries(svcs)) s.routes.forEach((r, d) => { const seq = r.map(c => idx.get(c)).filter(v => v != null); if (seq.length > 1) add('bus', no, d, seq); });
      RAIL_SEQ.forEach(([line, seq]) => { const a = seq.map(s => idx.get(s.id)); add('rail', line, 0, a); add('rail', line, 1, [...a].reverse()); });
      const at = nodes.map(() => []);
      pats.forEach((p, pi) => p.seq.forEach((n, k) => at[n].push(pi, k)));
      const grid = new Map(), cell = (la, ln) => Math.floor(la / 0.004) + ':' + Math.floor(ln / 0.004);
      nodes.forEach(n => { const c = cell(n.lat, n.lng); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(n); });
      const around = (la, ln, r) => {
        const out = [], span = Math.ceil(r / 430);
        for (let a = -span; a <= span; a++) for (let b = -span; b <= span; b++) for (const n of grid.get(cell(la + a * 0.004, ln + b * 0.004)) || []) { const m = metres(la, ln, n.lat, n.lng); if (m <= r) out.push([n.i, m]); }
        return out.sort((x, y) => x[1] - y[1]);
      };
      const foot = nodes.map(n => around(n.lat, n.lng, n.kind === 'mrt' ? 450 : 320).filter(([j]) => j !== n.i));
      nodes.forEach(n => { if (n.kind === 'mrt') foot[n.i].forEach(([j, m]) => { if (!foot[j].some(f => f[0] === n.i)) foot[j].push([n.i, m]); }); });
      return NET = { nodes, idx, pats, at, around, foot, svcs };
    })();
    netWait.catch(() => {}).finally(() => { netWait = null; });
    return netWait;
  }
  const busWait = no => /[A-Za-z]$|^6[5-7]\d$/.test(no) ? 14 : 6; // lettered and city express buses run less often
  const WALK = 1.25 / 75; // minutes per straight-line metre

  /* ---------- trip search: rounds of "one more ride" over every bus and train route ---------- */
  function findTrips(net, A, B, only) {
    const N = net.nodes.length, R = only === 'rail' ? 1500 : 700;
    const usable = n => !only || (only === 'rail' ? net.nodes[n].kind === 'mrt' : net.nodes[n].kind === 'stop');
    const access = P => { let r = net.around(P.lat, P.lng, R).filter(([n]) => usable(n)); if (r.length < 3) r = net.around(P.lat, P.lng, 2500).filter(([n]) => usable(n)).slice(0, 8); return r; };
    const end = new Map(access(B).map(([n, m]) => [n, m * WALK * 1.15]));
    let best = new Float64Array(N).fill(Infinity), marked = new Set();
    const rounds = [], prev0 = new Map();
    for (const [n, m] of access(A)) { best[n] = m * WALK * 1.15; prev0.set(n, { walk: true }); marked.add(n); }
    rounds.push({ t: Float64Array.from(best), from: prev0 });
    const found = [];
    for (let k = 1; k <= 4 && marked.size; k++) {
      const pt = rounds[k - 1].t, t = Float64Array.from(pt), from = new Map(), q = new Map();
      for (const n of marked) { const l = net.at[n]; for (let i = 0; i < l.length; i += 2) { const p = l[i]; if (only && net.pats[p].type !== only) continue; if (!q.has(p) || q.get(p) > l[i + 1]) q.set(p, l[i + 1]); } }
      const next = new Set();
      for (const [pi, start] of q) {
        const p = net.pats[pi], wait = (p.type === 'bus' ? busWait(p.line) : 3) + (k > 1 ? 2.5 : 0);
        let board = -1, base = Infinity;
        for (let i = start; i < p.seq.length; i++) {
          const n = p.seq[i];
          if (board >= 0) { const v = base + p.cum[i]; if (v < t[n] - 0.01) { t[n] = v; from.set(n, { p: pi, a: board, b: i }); next.add(n); } }
          const v = pt[n] + wait - p.cum[i];
          if (v < base) { base = v; board = i; }
        }
      }
      for (const n of [...next]) for (const [j, m] of net.foot[n]) { if (!usable(j)) continue; const v = t[n] + m * WALK * 1.1 + 0.5; if (v < t[j] - 0.01) { t[j] = v; from.set(j, { w: n }); next.add(j); } }
      rounds.push({ t, from }); marked = next;
      let bn = -1, bv = Infinity;
      for (const [n, w] of end) if (next.has(n) && t[n] + w < bv) { bv = t[n] + w; bn = n; }
      if (bn >= 0) found.push([k, bn]);
    }
    return found.map(([k, n]) => trace(net, rounds, k, n, A, B)).filter(Boolean);
  }
  function trace(net, rounds, k, n, A, B) {
    const legs = [], pt = i => ({ name: net.nodes[i].name, lat: net.nodes[i].lat, lng: net.nodes[i].lng, node: net.nodes[i] });
    const walk = (a, b) => { const m = metres(a.lat, a.lng, b.lat, b.lng) * 1.25; if (m > 25) legs.unshift({ type: 'walk', a, b, m, min: m / 75 }); };
    walk(pt(n), B);
    let guard = 0;
    while (k > 0 && guard++ < 20) {
      const f = rounds[k].from.get(n);
      if (!f) { k--; continue; }
      if (f.w != null) { walk(pt(f.w), pt(n)); n = f.w; continue; }
      const p = net.pats[f.p];
      legs.unshift({ type: p.type, line: p.line, dir: p.dir, p, i: f.a, j: f.b, a: pt(p.seq[f.a]), b: pt(p.seq[f.b]), stops: p.seq.slice(f.a, f.b + 1), min: p.cum[f.b] - p.cum[f.a], wait: p.type === 'bus' ? busWait(p.line) : 3 });
      n = p.seq[f.a]; k--;
    }
    walk(A, pt(n));
    const rides = legs.filter(l => l.type !== 'walk');
    if (!rides.length) return null;
    // Two rides in a row on one line (a loop closing) read as a single ride.
    rides.filter(l => l.type === 'bus').forEach(l => { l.also = net.pats.filter(p => p.type === 'bus' && p.line !== l.line && p.seq.includes(l.stops[0]) && p.seq.indexOf(l.stops.at(-1)) > p.seq.indexOf(l.stops[0])).map(p => p.line).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4); });
    const min = legs.reduce((s, l) => s + l.min + (l.wait || 0), 0);
    return { legs, min, walk: legs.reduce((s, l) => s + (l.type === 'walk' ? l.m : 0), 0), changes: rides.length - 1, sig: rides.map(l => l.line + ':' + l.a.node.code + ':' + l.b.node.code).join('|') };
  }
  function plan(net, A, B) {
    const all = [...findTrips(net, A, B), ...findTrips(net, A, B, 'rail'), ...findTrips(net, A, B, 'bus')];
    const seen = new Map();
    for (const t of all) { const k = t.legs.filter(l => l.type !== 'walk').map(l => l.line).join('|'); if (!seen.has(k) || seen.get(k).min > t.min) seen.set(k, t); }
    let list = [...seen.values()].sort((a, b) => a.min - b.min);
    if (!list.length) return [];
    const fast = list[0].min, noTrain = t => t.legs.every(l => l.type !== 'rail'), bus = list.find(noTrain);
    // Drop options that are slower without saving a change or any walking; always keep the best bus-only one.
    list = list.filter(t => t.min <= fast * 1.7 + 10 && (t === bus || !list.some(o => o !== t && o.min <= t.min && o.changes <= t.changes && o.walk <= t.walk + 60)));
    const few = list.reduce((a, b) => b.changes < a.changes ? b : a), least = list.reduce((a, b) => b.walk < a.walk - 80 ? b : a);
    const pick = [...new Set([list[0], few, least, ...list])].slice(0, 5).sort((a, b) => a.min - b.min);
    pick.forEach(t => { t.tag = t === list[0] ? 'Fastest' : t === few && few.changes < list[0].changes ? (t.changes ? 'Fewer changes' : 'No changes') : t === least && t.walk < list[0].walk - 80 ? 'Less walking' : t === bus && !noTrain(list[0]) ? 'Bus only' : ''; });
    return pick;
  }

  /* ---------- road directions (OpenStreetMap) ---------- */
  const ROAD = { walk: 'routed-foot', bike: 'routed-bike', car: 'routed-car' };
  async function road(mode, a, b) {
    const r = await fetch(`https://routing.openstreetmap.de/${ROAD[mode]}/route/v1/driving/${a.lng.toFixed(5)},${a.lat.toFixed(5)};${b.lng.toFixed(5)},${b.lat.toFixed(5)}?overview=full&geometries=geojson&steps=true`, { signal: AbortSignal.timeout(15000) });
    const j = await r.json(), x = j.routes?.[0];
    if (!x) throw new Error('No path found.');
    return { m: x.distance, min: x.duration / 60, line: x.geometry.coordinates.map(c => [c[1], c[0]]), steps: x.legs.flatMap(l => l.steps).map(s => ({ text: stepText(s), m: s.distance })) };
  }
  function stepText(s) {
    const { type, modifier: d = '', exit } = s.maneuver, on = s.name ? ' onto ' + s.name : '';
    if (type === 'depart') return 'Start' + (s.name ? ' on ' + s.name : '');
    if (type === 'arrive') return 'Arrive' + (/left|right/.test(d) ? ', on your ' + (d.includes('left') ? 'left' : 'right') : '');
    if (/roundabout|rotary/.test(type)) return 'At the roundabout, take exit ' + (exit || 1) + on;
    if (type === 'merge') return 'Merge' + on;
    if (/ramp/.test(type)) return 'Take the ramp' + on;
    if (d === 'uturn') return 'Make a U-turn' + on;
    if (!d || d === 'straight') return 'Go straight' + (s.name ? ' on ' + s.name : '');
    return (type === 'fork' ? 'Keep ' : d.startsWith('slight') ? 'Bear ' : 'Turn ') + d.replace('slight ', '').replace('sharp ', 'sharp ') + on;
  }

  /* ---------- places ---------- */
  function localHits(q) {
    q = q.trim().toLowerCase(); if (!q) return [];
    const rank = s => { s = s.toLowerCase(); return s === q ? 0 : s.startsWith(q) ? 1 : s.includes(' ' + q) ? 2 : s.includes(q) ? 3 : 9; };
    const out = ST.map(s => [Math.min(rank(s.name), ...s.codes.map(c => c.toLowerCase() === q ? 0 : 9)), { kind: 'mrt', name: s.name, sub: s.codes.join(' · '), lat: s.lat, lng: s.lng, id: s.id }]).filter(r => r[0] < 9);
    if (NET && q.length > 1) for (const n of NET.nodes) if (n.kind === 'stop') { const r = Math.min(rank(n.name) + 0.5, n.code.startsWith(q) ? 0.2 : 9, rank(n.road) + 2); if (r < 7) out.push([r, { kind: 'stop', name: n.name, sub: n.code + ' · ' + n.road, lat: n.lat, lng: n.lng, id: n.code }]); }
    return out.sort((a, b) => a[0] - b[0]).map(r => r[1]);
  }
  async function placeHits(q) {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=7&lang=en&bbox=103.59,1.15,104.1,1.48&lat=1.35&lon=103.82`, { signal: AbortSignal.timeout(9000) });
    if (!r.ok) return [];
    const seen = new Set();
    return (await r.json()).features.filter(f => f.properties.countrycode === 'SG' && f.properties.osm_value !== 'bus_stop' && f.properties.osm_key !== 'railway').map(f => {
      const p = f.properties, addr = [p.housenumber, p.street].filter(Boolean).join(' ');
      return { kind: 'place', name: p.name || addr || 'Place', sub: [p.name ? addr : '', p.postcode ? 'S' + p.postcode : p.district || ''].filter(Boolean).join(' · '), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] };
    }).filter(p => { const k = p.name + p.sub; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  function locate() {
    askCompass();
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('This browser cannot share a location.'));
      navigator.geolocation.getCurrentPosition(p => { S.me = { kind: 'me', name: 'My location', sub: '', lat: p.coords.latitude, lng: p.coords.longitude }; showMe(); startLive(); res(S.me); },
        e => rej(new Error(e.code === 1 ? 'Location is blocked. Allow it in your browser, or type a place.' : 'Could not find your location. Try again or type a place.')), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
    });
  }

  /* ---------- live bus times ---------- */
  const BUS = 'https://lockinlah-bus.qiqi-kjqkjq.workers.dev/arrivals?stop=';
  const times = new Map();
  async function arrivals(code) {
    const old = times.get(code); if (old && Date.now() - old.at < 12000) return old.v;
    const r = await fetch(BUS + encodeURIComponent(code), { signal: AbortSignal.timeout(12000) }), j = await r.json();
    if (!r.ok) throw new Error('Live bus times are not available right now.');
    const v = steady(old?.v || [], j.services || []); times.set(code, { at: Date.now(), v }); return v;
  }
  /* The minutes used to jump up and down, because every reading was rounded and shown as it came. Now each bus keeps one arrival time.
     It counts down by itself, and moves only when a new reading no longer fits it. Buses stay in number order, so a row never changes place */
  function steady(before, list) {
    const now = Date.now(), next = list.map(s => {
      const had = [...(before.find(o => o.no === s.no)?.next || [])];
      return { ...s, seen: now, next: (s.next || []).filter(b => b.mins != null).map(b => {
        const exact = b.sec != null, mid = now + (exact ? b.sec * 1000 : b.mins * 60000), room = exact ? 15000 : 30000; let k = -1, gap = 150000;
        had.forEach((o, i) => { const d = Math.abs(o.t - mid); if (d < gap) { gap = d; k = i; } });
        const same = k < 0 ? null : had.splice(k, 1)[0]; return { ...b, t: same ? Math.min(mid + room, Math.max(mid - room, same.t)) : mid };
      }).sort((a, b) => a.t - b.t) };
    });
    for (const o of before) if (now - o.seen < 90000 && !next.some(s => s.no === o.no)) next.push({ ...o, next: o.next.filter(b => b.t > now - 20000) }); // left out of one reading: keep the row a little longer
    return next.sort((a, b) => parseInt(a.no) - parseInt(b.no) || (a.no < b.no ? -1 : 1));
  }
  const left = b => Math.max(0, Math.floor((b.t - Date.now()) / 60000)), leftText = b => left(b) ? (b.live === false ? '~' : '') + left(b) : 'Now'; // whole minutes left, never rounded up
  const destOf = (no, code) => { const rs = NET?.svcs[no]?.routes || [], r = rs.find(x => x.includes(code) && x.at(-1) !== code) || rs[0]; const n = r && NET.nodes[NET.idx.get(r.at(-1))]; return n ? n.name : ''; };
  const eta = b => { if (!b) return '<span class="dm-eta"><b>–</b></span>'; const w = /Seats/.test(b.load) ? 33 : /Standing available/.test(b.load) ? 66 : b.load ? 100 : 0, c = w < 40 ? '#22a652' : w < 70 ? '#e0a100' : '#e5484d'; return `<span class="dm-eta" title="${esc([b.load, b.type && b.type + ' deck', b.live === false && 'from the timetable, not tracked'].filter(Boolean).join(' · '))}"><b data-t="${Math.round(b.t)}"${b.live === false ? ' data-guess' : ''}>${leftText(b)}</b><i><u style="width:${w}%;background:${c}"></u></i></span>`; };
  const busRow = (s, code) => { const on = saved().buses.some(b => b.no === s.no && b.stop === code); return `<div class="dm-bus"><button type="button" class="dm-busno" data-dm="svc" data-v="${esc(s.no)}" data-stop="${esc(code)}"><b>${esc(s.no)}</b><small>${esc(destOf(s.no, code))}</small></button>${eta(s.next[0])}${eta(s.next[1])}${eta(s.next[2])}<button type="button" class="dm-ib${on ? ' on' : ''}" data-dm="savebus" data-v="${esc(s.no)}" data-stop="${esc(code)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Save'} bus ${esc(s.no)}">${ic('heart', on)}</button></div>`; };
  const busHead = '<div class="dm-bus dm-bushead" aria-hidden="true"><span>Bus</span><span>Next</span><span>2nd</span><span>3rd</span><span></span></div>';

  /* ---------- page ---------- */
  const CSS = `.dm-page{display:grid;gap:12px;max-width:1240px;margin:0 auto}.dm-page button{font:inherit;margin:0}.dm-head{display:flex;align-items:center;gap:12px;min-width:0}.dm-head h2{margin:0;font-size:27px;line-height:1.1}
.dm-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;border:1px solid var(--line);border-radius:14px;background:var(--zone)}.dm-tabs button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:4px 8px;border:0;border-radius:10px;background:none;color:var(--ink);font-size:14px;font-weight:650;cursor:pointer}.dm-tabs button[aria-selected=true]{background:var(--co);color:var(--coi)}
.dm-body{display:grid;grid-template-columns:minmax(320px,390px) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);grid-template-areas:"top map" "list map";gap:12px;height:max(480px,calc(100dvh - 190px))}.dm-top{grid-area:top;display:grid;gap:10px;min-width:0}.dm-list{grid-area:list;overflow-y:auto;min-width:0;display:grid;gap:8px;align-content:start;overscroll-behavior:contain;padding-bottom:4px}.dm-map{grid-area:map;position:relative;min-width:0;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--zone);isolation:isolate}.dm-map>.dm-lf{position:absolute;inset:0;background:var(--zone)}
.dm-fields{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center;gap:4px;padding:6px 6px 6px 14px;border:1px solid var(--line);border-radius:16px;background:var(--zone)}.dm-f{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;min-height:46px}.dm-f+.dm-f{border-top:1px solid var(--line)}.dm-f label{font-size:13px;color:var(--mut)}.dm-page .dm-f input,.dm-page .dm-find input{width:100%;min-width:0;min-height:44px;margin:0;padding:4px 6px;border:0;background:none;color:var(--ink);font:inherit;font-size:16px;outline:none;box-shadow:none}.dm-f:focus-within label{color:var(--co);font-weight:700}
.dm-ib{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:12px;background:none;color:var(--mut);cursor:pointer;flex:none}.dm-ib:hover,.dm-ib.on{color:var(--co)}.dm-find{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:6px;padding:2px 4px 2px 14px;border:1px solid var(--line);border-radius:14px;background:var(--zone)}.dm-find>svg{color:var(--mut)}.dm-find:focus-within,.dm-fields:focus-within{border-color:var(--co)}
.dm-modes{display:grid;grid-template-columns:1.35fr 1fr 1fr 1fr;gap:6px}.dm-modes button,.dm-chip{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:4px 12px;border:1px solid var(--line);border-radius:12px;background:var(--zone);color:var(--ink);font-size:13.5px;font-weight:600;cursor:pointer;white-space:nowrap}.dm-modes button{padding:4px}.dm-modes button[aria-pressed=true]{border-color:var(--co);color:var(--co)}.dm-chip.main{background:var(--co);color:var(--coi);border-color:var(--co)}
.dm-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 14px;border:1px solid var(--line);border-radius:14px;background:var(--zone);color:var(--ink);text-align:left;cursor:pointer}.dm-row:hover{border-color:var(--co)}.dm-row>svg{color:var(--mut)}.dm-row b,.dm-row small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dm-row b{font-size:15px}.dm-row small{color:var(--mut);font-size:12.5px;margin-top:2px}.dm-row em{font-style:normal;font-weight:700;font-size:13.5px;color:var(--co)}
.dm-trip{display:grid;gap:8px;width:100%;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--zone);color:var(--ink);text-align:left;cursor:pointer}.dm-trip:hover{border-color:var(--co)}.dm-trip-h{display:flex;align-items:baseline;gap:8px}.dm-trip-h b{font-size:20px}.dm-trip-h span{color:var(--mut);font-size:13px}.dm-trip-h em{margin-left:auto;font-style:normal;font-size:12px;font-weight:700;color:var(--co)}.dm-legs{display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:13px;color:var(--mut)}.dm-legs svg{width:16px;height:16px}.dm-legs>svg.sep{width:12px;height:12px;opacity:.6}
.dm-code,.dm-no{display:inline-flex;align-items:center;min-height:22px;padding:1px 7px;border-radius:7px;color:#fff;font-size:12px;font-weight:750;letter-spacing:.02em;white-space:nowrap}.dm-code[style*="fa9e0d"]{color:#241600}.dm-no{background:#1f7a3d}.dm-codes{display:inline-flex;flex-wrap:wrap;gap:3px}
.dm-step{position:relative;display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:4px 10px;padding:0 4px 14px 0;font-size:14px}.dm-step::before{content:"";position:absolute;left:12px;top:26px;bottom:-2px;width:4px;border-radius:2px;background:var(--c,transparent)}.dm-step.walk::before{background:repeating-linear-gradient(var(--mut) 0 4px,transparent 4px 9px)}.dm-step:last-child::before{display:none}.dm-step>svg{margin:2px 4px;color:var(--mut)}.dm-step p{margin:0}.dm-step p+p{margin-top:3px}.dm-step small,.dm-step summary{color:var(--mut);font-size:12.5px}.dm-step time{color:var(--mut);font-size:13px;white-space:nowrap}.dm-step details{margin-top:4px}.dm-step summary{cursor:pointer;min-height:28px}.dm-step ol{margin:4px 0 0;padding-left:20px;display:grid;gap:5px;font-size:13px}.dm-live{color:#1c9a4b;font-weight:700}
.dm-card{padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--zone)}.dm-title{display:flex;align-items:center;gap:6px}.dm-title>div{flex:1;min-width:0}.dm-title b{display:block;font-size:17px;overflow-wrap:anywhere}.dm-title small{color:var(--mut)}.dm-acts{display:flex;flex-wrap:wrap;gap:8px}.dm-list h3{margin:8px 0 0;font-size:14px;color:var(--mut)}.dm-note{margin:0;padding:10px 4px;color:var(--mut);font-size:13.5px;line-height:1.5}
.dm-bus{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(3,minmax(0,.8fr)) 40px;align-items:center;gap:6px;min-height:64px;padding:6px 4px 6px 14px;border:1px solid var(--line);border-radius:14px;background:var(--zone)}.dm-bushead{min-height:0;padding-block:0;border-color:transparent;background:none;font-size:12px;color:var(--mut);text-align:center}.dm-bushead span:first-child{text-align:left}.dm-busno{display:block;min-width:0;min-height:44px;padding:0;border:0;background:none;color:var(--ink);text-align:left;cursor:pointer}.dm-busno b{display:block;font-size:20px;line-height:1.1}.dm-busno small{display:block;color:var(--mut);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dm-eta{display:grid;justify-items:center;gap:5px}.dm-eta b{font-size:17px}.dm-eta i{display:block;width:80%;height:4px;border-radius:2px;background:var(--line);overflow:hidden}.dm-eta u{display:block;height:100%}.dm-bus .dm-ib{width:40px}
.dm-fl{position:absolute;right:10px;z-index:500;display:grid;gap:6px}.dm-fl.t{top:10px}.dm-fl.b{bottom:26px}.dm-fl button{display:grid;place-items:center;width:42px;height:42px;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--zone);color:var(--ink);cursor:pointer}.dm-hint{position:absolute;left:50%;top:12px;z-index:500;transform:translateX(-50%);max-width:calc(100% - 130px);padding:8px 14px;border-radius:12px;background:var(--co);color:var(--coi);font-size:13.5px;font-weight:650;text-align:center}
.dm-map .leaflet-container .leaflet-control-attribution{background:color-mix(in srgb,var(--zone) 85%,transparent);color:var(--mut);font-size:10px}.dm-map .leaflet-container .leaflet-control-attribution a{color:inherit}.dm-map .leaflet-container{font:inherit}.dm-pin{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#1f7a3d;color:#fff;border:2px solid #fff;box-shadow:0 1px 4px #0007}.dm-pin svg{width:14px;height:14px}.dm-pin.sel{transform:scale(1.35);background:#d97706}.dm-pin.a{background:#1f7a3d}.dm-pin.b{background:#d42e12}.dm-medot{width:16px;height:16px;border-radius:50%;background:#2f7bff;border:3px solid #fff;box-shadow:0 0 0 6px #2f7bff40}.dm-map .leaflet-tooltip{border:0;border-radius:8px;font-weight:600}
.dm-rail .dm-body{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);grid-template-areas:"top" "map"}.dm-rail .dm-list{position:absolute}.dm-svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}.dm-svg:active{cursor:grabbing}.dm-svg .s{cursor:pointer}.dm-stcard{position:absolute;left:12px;bottom:12px;z-index:5;width:min(400px,calc(100% - 24px));max-height:calc(100% - 24px);overflow-y:auto;display:grid;gap:10px;box-shadow:0 8px 30px #0006}.dm-railbar{display:flex;flex-wrap:wrap;gap:8px}.dm-railbar .dm-find{flex:1 1 220px}.dm-seg{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px;border:1px solid var(--line);border-radius:14px;background:var(--zone)}.dm-seg button{min-height:38px;padding:2px 16px;border:0;border-radius:11px;background:none;color:var(--mut);font-size:13.5px;font-weight:650;cursor:pointer;white-space:nowrap}.dm-seg button[aria-pressed=true]{background:var(--co);color:var(--coi)}.dm-railbar [data-dm=png]{margin-left:auto}
.dm-me{position:relative;width:100px;height:100px}.dm-me .dm-medot{position:absolute;left:39px;top:39px;box-sizing:border-box;width:22px;height:22px}.dm-cone{position:absolute;inset:0;transition:transform .2s linear}.dm-cone[hidden]{display:none}
.dm-classic .dm-body{display:grid;grid-template-rows:auto auto;height:auto}.dm-classic .dm-map{height:auto!important;min-height:0;border:0;border-radius:0;background:none;overflow:visible}.mc{display:grid;gap:10px}.mc-pick{display:grid;grid-template-columns:minmax(0,1fr) 44px minmax(0,1fr) minmax(0,1fr);gap:8px}.dm-page .mc-pick :is(select,input){width:100%;min-width:0;min-height:44px;margin:0;padding:6px 10px;border:1px solid var(--line);border-radius:12px;background-color:var(--zone);color:var(--ink);font-size:14px}.mc-b{min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:12px;background:var(--zone);color:var(--ink);cursor:pointer}.mc-lines{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.mc-lines .chip{flex:none}.mc-stage{position:relative;height:max(420px,calc(100dvh - 330px));border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--bg)}#mrt-svg{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}#mrt-svg:active{cursor:grabbing}.mc-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--mut);font-size:13px}
@media(max-width:860px){.dm-body{grid-template-columns:minmax(0,1fr);grid-template-rows:none;grid-template-areas:"top" "map" "list";height:auto}.dm-map{height:44dvh;min-height:280px}.dm-list{overflow:visible}.dm-typing .dm-map{display:none}.dm-rail .dm-map{height:max(380px,calc(100dvh - 300px))}.dm-rail .dm-list{display:none}}
@media(max-width:600px){.dm-head h2{font-size:25px}.mc-pick{grid-template-columns:minmax(0,1fr) 44px minmax(0,1fr)}.mc-pick input{grid-column:1/-1}.mc-stage{height:max(340px,calc(100dvh - 400px))}.dm-railbar [data-dm=png] span{display:none}.dm-railbar .dm-seg{flex:1}.dm-rail:not(.dm-classic) .dm-find{order:5;flex-basis:100%}}
@media(max-width:480px){.dm-tabs button{flex-direction:column;gap:2px;font-size:11.5px;min-height:52px;padding:4px 2px}.dm-modes button{flex-direction:column;gap:1px;font-size:11.5px;min-height:50px}}`;

  const TABS = [['dir', 'dir', 'Directions'], ['near', 'near', 'Nearby'], ['saved', 'heart', 'Saved'], ['rail', 'map', 'MRT Map']];
  const isDark = () => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(document.body).backgroundColor; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return d[0] * 0.3 + d[1] * 0.6 + d[2] * 0.1 < 128; };
  const $ = s => root?.querySelector(s);

  /* another page asks for directions to a place */
  window.mapGoTo = p => { S.tab = 'dir'; S.to = { kind: 'place', name: String(p.name), sub: '', lat: +p.lat, lng: +p.lng }; S.trips = null; S.trip = null; S.road = null; S.err = ''; S.field = ''; S.q = ''; S.hits = []; window.openNavPage('mrt'); };
  /* Revi asks this for "how do I get from A to B". Places must be in Singapore and really carry the words asked for. */
  const NICK = { amk: 'ang mo kio', tpy: 'toa payoh', cck: 'choa chu kang', nyp: 'nanyang polytechnic', tp: 'temasek polytechnic', sp: 'singapore polytechnic', np: 'ngee ann polytechnic', rp: 'republic polytechnic', nus: 'national university of singapore', ntu: 'nanyang technological university', smu: 'singapore management university', mbs: 'marina bay sands', airport: 'changi airport' };
  async function placeNamed(q) {
    q = String(q).toLowerCase().replace(/\s+(?:mrt|lrt)?(?:\s+station)?$/, '').trim(); q = NICK[q] || q; if (q.length < 3) return null;
    const st = ST.find(s => s.name.toLowerCase() === q); if (st) return { name: st.name, lat: st.lat, lng: st.lng };
    const words = q.split(/\s+/).filter(w => w.length > 2 && !/^(?:the|and|poly)$/.test(w)), has = p => words.length && words.every(w => (p.name + ' ' + p.sub).toLowerCase().includes(w));
    return (await placeHits(q).catch(() => [])).find(has) || localHits(q).find(has) || null;
  }
  window.sgRoute = async function sgRoute(from, to, how = '') {
    const [A, B, net] = await Promise.all([placeNamed(from), placeNamed(to), loadNet()]); if (!A || !B || metres(A.lat, A.lng, B.lat, B.lng) < 100) return null;
    const all = plan(net, A, B), has = (t, k) => t.legs.some(l => l.type === k), t = how ? findTrips(net, A, B, how).filter(x => has(x, how)).sort((a, b) => a.min + a.changes * 4 - b.min - b.changes * 4)[0] || all[0] : all[0]; if (!t) return null;
    const steps = t.legs.map(l => l.type === 'walk' ? `Walk ${dist(l.m)} to ${l.b.name === B.name ? '**' + B.name + '**' : l.b.name}` : l.type === 'bus' ? `Bus **${[l.line, ...(l.also || [])].slice(0, 3).join('** or **')}** from ${l.a.name} to ${l.b.name} (${l.stops.length - 1} stop${l.stops.length > 2 ? 's' : ''})` : `**${LINES[l.line].name}** from ${l.a.name} to ${l.b.name} (${l.stops.length - 1} stop${l.stops.length > 2 ? 's' : ''}${l.line === 'CC' || l.p.seq[0] === l.p.seq.at(-1) ? '' : ', towards ' + net.nodes[l.p.seq.at(-1)].name})`);
    const h = sgHour(); return { from: A.name, to: B.name, min: mins(t.min).trim(), arrive: clock(t.min), changes: t.changes, steps, bus: !has(t, 'rail'), late: h > 0.4 && h < 5.4 };
  };
  window.mrtPage = function mrtPage() {
    if (typeof setAppView === 'function') setAppView('mrt'); else if (typeof window.VIEW !== 'undefined') window.VIEW = 'mrt';
    const app = document.getElementById('app'); if (!app) return;
    if (!document.getElementById('dm-css')) { const s = document.createElement('style'); s.id = 'dm-css'; s.textContent = CSS; document.head.append(s); }
    if (map) { map.remove(); map = null; } stopLive();
    app.innerHTML = `<div class="dm-page"><header class="dm-head"><button type="button" class="backbtn" data-a="fun-overview" title="Back" aria-label="Back">${ic('back')}</button><h2>Direction Map</h2></header>
      <div class="dm-tabs" role="tablist" aria-label="Direction Map">${TABS.map(([k, i, l]) => `<button type="button" role="tab" data-dm="tab" data-v="${k}">${ic(i)}<span>${l}</span></button>`).join('')}</div>
      <div class="dm-body"><div class="dm-top"></div><div class="dm-list" aria-live="polite"></div><div class="dm-map"></div></div></div>`;
    root = app.querySelector('.dm-page');
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('focusin', e => { const f = e.target.dataset?.f; if (f && S.field !== f) { S.field = f; S.q = ''; e.target.select(); S.hits = []; drawList(); } });
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('input')) { e.preventDefault(); $('.dm-list [data-dm=hit],.dm-list [data-dm=stop],.dm-list [data-dm=svc]')?.click(); } });
    clearInterval(timer);
    let beat = 0; const wake = () => { if (!root?.isConnected) { document.removeEventListener('visibilitychange', wake); return; } if (document.visibilityState === 'visible') { beat = 0; void refreshLive(); } };
    document.addEventListener('visibilitychange', wake); // back from another app: read the times at once
    timer = setInterval(() => { if (!root?.isConnected) { clearInterval(timer); return; } if (document.visibilityState !== 'visible') return; if (++beat % 10 === 0) void refreshLive(); countDown(); }, 2000);
    draw();
    startNet();
  };
  function startNet() {
    S.err = ''; S.netErr = false;
    if (root?.isConnected) drawList();
    loadNet().then(() => {
      S.netErr = false; S.err = '';
      if (root?.isConnected) { drawList(); showStops(); if (S.tab === 'dir' && S.from && S.to && !S.trips) void go(); }
    }, () => {
      S.netErr = true; S.err = 'Could not load bus data. Check your internet and try again.';
      if (root?.isConnected) drawList();
    });
  }
  function draw() {
    root.classList.toggle('dm-rail', S.tab === 'rail'); root.classList.toggle('dm-classic', S.tab === 'rail' && !!window.mrtClassic);
    root.querySelectorAll('.dm-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === S.tab));
    drawTop(); drawList(); void drawMap();
  }
  const style = () => store.get('amlq-mrt-style', 'classic') === 'lta' ? 'lta' : 'classic';
  function drawTop() {
    const top = $('.dm-top');
    if (S.tab === 'dir') {
      const f = (k, l, h) => `<div class="dm-f"><label for="dm-${k}">${l}</label><input id="dm-${k}" data-f="${k}" type="text" autocomplete="off" enterkeyhint="search" placeholder="${h}" value="${esc(S[k]?.name || '')}">${S[k] ? `<button type="button" class="dm-ib" data-dm="clear" data-v="${k}" aria-label="Clear ${l}">${ic('x')}</button>` : ''}</div>`;
      top.innerHTML = `<div class="dm-fields"><div>${f('from', 'From', 'Choose start')}${f('to', 'To', 'Where to?')}</div><button type="button" class="dm-ib" data-dm="swap" aria-label="Swap start and destination">${ic('swap')}</button></div>
        <div class="dm-modes" role="group" aria-label="Travel by">${[['transit', 'bus', 'Bus & MRT'], ['walk', 'walk', 'Walk'], ['bike', 'bike', 'Cycle'], ['car', 'car', 'Drive']].map(([k, i, l]) => `<button type="button" data-dm="mode" data-v="${k}" aria-pressed="${S.mode === k}">${ic(i)}<span>${l}</span></button>`).join('')}</div>`;
    } else if (S.tab === 'near') {
      top.innerHTML = `<div class="dm-find">${ic('search')}<input data-find type="search" autocomplete="off" aria-label="Search buses and bus stops" placeholder="Search buses and bus stops" value="${esc(S.find)}"><button type="button" class="dm-ib" data-dm="locate" aria-label="Stops near me">${ic('gps')}</button></div>`;
    } else if (S.tab === 'rail') {
      const lta = style() === 'lta';
      top.innerHTML = `<div class="dm-railbar"><div class="dm-seg" role="group" aria-label="Map style">${[['classic', 'Classic'], ['lta', 'LTA style']].map(([k, l]) => `<button type="button" data-dm="style" data-v="${k}" aria-pressed="${style() === k}">${l}</button>`).join('')}</div>${lta && !window.mrtClassic ? `<div class="dm-find">${ic('search')}<input data-find type="search" list="dm-stations" autocomplete="off" aria-label="Find a station" placeholder="Find a station"><datalist id="dm-stations">${ST.map(s => `<option value="${esc(s.name)}">${s.codes.join(' ')}</option>`).join('')}</datalist><span></span></div><button type="button" class="dm-chip" data-dm="theme" aria-label="Switch light or dark map">${ic('sun')}</button>` : ''}<button type="button" class="dm-chip" data-dm="png" aria-label="Download image">${ic('down')}<span>Download</span></button></div>`;
    } else top.innerHTML = '';
  }
  const hitRow = (p, i) => `<button type="button" class="dm-row" data-dm="hit" data-v="${i}">${ic(p.kind === 'mrt' ? 'train' : p.kind === 'stop' ? 'bus' : p.kind === 'me' ? 'gps' : 'pin')}<span><b>${esc(p.name)}</b>${p.sub ? `<small>${esc(p.sub)}</small>` : ''}</span><span></span></button>`;
  const stopRow = (n, m) => `<button type="button" class="dm-row" data-dm="stop" data-v="${esc(n.code)}">${ic('bus')}<span><b>${esc(n.name)}</b><small>${esc(n.code)} · ${esc(n.road)}</small></span>${m != null ? `<em>${dist(m)}</em>` : '<span></span>'}</button>`;
  const note = t => `<p class="dm-note">${t}</p>`;
  function drawList() {
    const list = $('.dm-list'); if (!list) return;
    root.classList.toggle('dm-typing', S.tab === 'dir' && !!S.field && !S.pick);
    if (S.tab === 'rail') { list.innerHTML = ''; return; }
    const err = S.err ? `<div class="dm-note" role="alert"><p style="margin:0 0 8px">${esc(S.err)}</p>${S.netErr || !NET ? '<button type="button" class="dm-chip main" data-dm="retry">Try again</button>' : ''}</div>` : '';
    if (S.svc) { list.innerHTML = svcHTML(); return; }
    if (S.stop) { list.innerHTML = stopHTML(); return; }
    if (S.tab === 'dir') {
      if (S.field) {
        if (!S.q) S.hits = store.get(RECENT_KEY, []);
        list.innerHTML = (S.q ? '' : `<div class="dm-acts"><button type="button" class="dm-chip" data-dm="useme">${ic('gps')}My location</button><button type="button" class="dm-chip" data-dm="pick">${ic('pin')}Choose on map</button></div>${S.hits.length ? '<h3>Recent</h3>' : ''}`) + err + S.hits.map(hitRow).join('') + (S.q && !S.hits.length ? note(S.busy ? 'Searching…' : 'Nothing found. Try a station, bus stop, building or postal code.') : '');
        return;
      }
      if (S.busy) list.innerHTML = note('Finding routes…');
      else if (S.trip) list.innerHTML = tripHTML(S.trip);
      else if (S.road) list.innerHTML = `<div class="dm-card"><div class="dm-title"><div><b>${mins(S.road.min)}</b><small>${dist(S.road.m)}${S.mode === 'car' ? ' · without traffic' : ''}</small></div>${saveRouteBtn()}</div></div><div class="dm-card"><ol style="margin:0;padding-left:20px;display:grid;gap:8px">${S.road.steps.map(s => `<li>${esc(s.text)}${s.m > 5 ? ` <small class="mut">${dist(s.m)}</small>` : ''}</li>`).join('')}</ol></div>`;
      else if (S.trips) list.innerHTML = err + (S.trips.length ? `<div class="dm-title"><div><small>${lateNote()}</small></div>${saveRouteBtn()}</div>` + S.trips.map((t, i) => `<button type="button" class="dm-trip" data-dm="trip" data-v="${i}"><span class="dm-trip-h"><b>${mins(t.min)}</b><span>arrive ${clock(t.min)}</span>${t.tag ? `<em>${t.tag}</em>` : ''}</span><span class="dm-legs">${t.legs.filter(l => l.type !== 'walk' || l.m > 60).map(l => l.type === 'walk' ? `${ic('walk')}${Math.max(1, Math.round(l.min))}` : l.type === 'bus' ? `<span class="dm-no">${esc(l.line)}</span>` : `<span class="dm-code" style="background:${LINES[l.line].color}">${LINES[l.line].key}</span>`).join(ic('next').replace('<svg', '<svg class="sep"'))}</span></button>`).join('') : note('No bus or MRT route found. Try Walk or Drive.'));
      else list.innerHTML = err + note('Choose a start and a destination. You’ll get bus, MRT and walking steps in one route.');
    } else if (S.tab === 'near') {
      const q = S.find.trim().toLowerCase();
      if (!NET) { list.innerHTML = err || note('Loading bus stops…'); return; }
      if (q) {
        const svc = Object.keys(NET.svcs).filter(k => k.toLowerCase().startsWith(q)).slice(0, 8);
        const stops = localHits(q).filter(h => h.kind === 'stop').slice(0, 25);
        list.innerHTML = svc.map(k => `<button type="button" class="dm-row" data-dm="svc" data-v="${esc(k)}"><span class="dm-no">${esc(k)}</span><span><b>Bus ${esc(k)}</b><small>${esc(NET.svcs[k].name)}</small></span><span></span></button>`).join('') + stops.map(h => stopRow(NET.nodes[NET.idx.get(h.id)])).join('') || note('No bus or stop found.');
      } else if (S.me) list.innerHTML = NET.around(S.me.lat, S.me.lng, 1200).filter(([n]) => NET.nodes[n].kind === 'stop').slice(0, 20).map(([n, m]) => stopRow(NET.nodes[n], m)).join('') || note('No bus stops within 1.2 km.');
      else list.innerHTML = err + `<button type="button" class="dm-chip main" data-dm="locate">${ic('gps')}Show stops near me</button>` + note('Or search a bus number, stop name, road or stop code.');
    } else {
      const v = saved();
      if (!v.routes.length && !v.buses.length && !v.stops.length) { list.innerHTML = note('Nothing saved yet. Press the heart on a route, a bus stop or a bus to keep it here.'); return; }
      const groups = {}; v.buses.forEach(b => (groups[b.stop] ||= []).push(b.no));
      list.innerHTML = (v.routes.length ? '<h3>Routes</h3>' + v.routes.map((r, i) => `<div class="dm-row" style="cursor:default;grid-template-columns:auto minmax(0,1fr) auto">${ic('dir')}<button type="button" class="dm-busno" data-dm="route" data-v="${i}"><b style="font-size:15px">${esc(r.to.name)}</b><small>from ${esc(r.from.name)}</small></button><button type="button" class="dm-ib" data-dm="delroute" data-v="${i}" aria-label="Remove route">${ic('x')}</button></div>`).join('') : '')
        + (v.buses.length ? '<h3>Buses</h3>' + busHead + Object.entries(groups).map(([stop, nos]) => { const live = times.get(stop)?.v, n = NET?.nodes[NET.idx.get(stop)]; return note(esc(n?.name || stop)).replace('dm-note"', 'dm-note" style="padding:4px"') + nos.map(no => busRow(live?.find(s => s.no === no) || { no, next: [] }, stop)).join(''); }).join('') : '')
        + (v.stops.length ? '<h3>Bus stops</h3>' + v.stops.map(c => { const n = NET?.nodes[NET.idx.get(c)]; return n ? stopRow(n) : ''; }).join('') : '');
      if (Object.keys(groups).some(c => !times.has(c))) refreshLive();
    }
  }
  const lateNote = () => { const h = sgHour(); return h > 0.4 && h < 5.4 ? 'Most buses and trains stop around midnight and start again after 5:30 am.' : 'Times are estimates. Open a route for live bus times.'; };
  const saveRouteBtn = () => { const on = saved().routes.some(sameRoute); return `<button type="button" class="dm-ib${on ? ' on' : ''}" data-dm="saveroute" aria-pressed="${on}" aria-label="${on ? 'Remove saved route' : 'Save this route'}">${ic('heart', on)}</button>`; };
  const sameRoute = r => S.from && S.to && r.from.name === S.from.name && r.to.name === S.to.name;
  function stopHTML() {
    const n = NET?.nodes[NET.idx.get(S.stop)], on = saved().stops.includes(S.stop);
    return `<div class="dm-card dm-title"><button type="button" class="dm-ib" data-dm="close" aria-label="Back to list">${ic('back')}</button><div><b>${esc(n?.name || 'Bus stop')}</b><small>${esc(S.stop)}${n ? ' · ' + esc(n.road) : ''}</small></div><button type="button" class="dm-ib${on ? ' on' : ''}" data-dm="savestop" aria-pressed="${on}" aria-label="${on ? 'Remove saved stop' : 'Save this stop'}">${ic('heart', on)}</button></div>
      <div class="dm-acts"><button type="button" class="dm-chip" data-dm="here" data-v="from">Start here</button><button type="button" class="dm-chip main" data-dm="here" data-v="to">Go here</button></div>
      ${S.arrErr ? note(esc(S.arrErr)) : !S.arr ? note('Loading live times…') : S.arr.length ? busHead + S.arr.map(s => busRow(s, S.stop)).join('') + note(`Minutes to arrival. The bar shows how full the bus is.${S.arr.some(s => s.next.some(b => b.live === false)) ? ' ~ is from the timetable, not a tracked bus.' : ''} <span data-ago></span>`) : note('No buses are coming right now. Services may have ended for the night.')}`;
  }
  function svcHTML() {
    const { no, dir } = S.svc, s = NET.svcs[no], seq = s.routes[dir].map(c => NET.nodes[NET.idx.get(c)]).filter(Boolean);
    return `<div class="dm-card dm-title"><button type="button" class="dm-ib" data-dm="close" aria-label="Back to list">${ic('back')}</button><div><b>Bus ${esc(no)}</b><small>to ${esc(seq.at(-1).name)} · ${seq.length} stops</small></div>${s.routes.length > 1 ? `<button type="button" class="dm-ib" data-dm="dir" aria-label="Show the other direction">${ic('swap')}</button>` : ''}</div>${seq.map(n => stopRow(n)).join('')}`;
  }
  function tripHTML(t) {
    let at = 0;
    const steps = t.legs.map((l, i) => {
      const start = at; at += l.min + (l.wait || 0);
      if (l.type === 'walk') return `<div class="dm-step walk">${ic('walk')}<div><p>Walk ${dist(l.path?.m || l.m)} to <b>${esc(l.b.name)}</b></p>${l.path ? `<details><summary>${l.path.steps.length} steps</summary><ol>${l.path.steps.map(s => `<li>${esc(s.text)}${s.m > 5 ? ' · ' + dist(s.m) : ''}</li>`).join('')}</ol></details>` : ''}</div><time>${mins(l.min)}</time></div>`;
      const n = l.stops.length - 1, mid = l.stops.slice(1, -1).map(x => `<li>${esc(NET.nodes[x].name)}</li>`).join('');
      const list = mid ? `<details><summary>${n} stops</summary><ol>${mid}</ol></details>` : '<small>1 stop</small>';
      if (l.type === 'bus') {
        const live = times.get(l.a.node.code)?.v, nos = [l.line, ...(l.also || [])];
        const up = live ? nos.map(no => [no, live.find(s => s.no === no)?.next?.slice(0, 2).map(b => left(b) || 'now')]).filter(x => x[1]?.length) : [];
        return `<div class="dm-step" style="--c:#1f7a3d">${ic('bus')}<div><p>${nos.map(no => `<span class="dm-no">${esc(no)}</span>`).join(' or ')}</p><p>From <b>${esc(l.a.name)}</b> <small>${esc(l.a.node.code)}</small></p>${up.length ? `<p class="dm-live">${up.map(([no, m]) => `${esc(no)}: ${m.join(', ')}${m.at(-1) === 'now' ? '' : ' min'}`).join(' · ')}</p>` : live && start < 45 ? '<p><small>No live time right now</small></p>' : ''}${list}<p>Get off at <b>${esc(l.b.name)}</b></p></div><time>${mins(l.min)}</time></div>`;
      }
      const L = LINES[l.line], end = NET.nodes[l.p.seq.at(-1)].name, loop = l.p.seq[0] === l.p.seq.at(-1) || l.line === 'CC', h = sgHour(), peak = (h > 7 && h < 9.5) || (h > 17.5 && h < 20);
      return `<div class="dm-step" style="--c:${L.color}">${ic('train')}<div><p>${badge(l.a.node.st.codes.find(c => c.startsWith(l.line)) || l.a.node.st.codes[0])} <b>${esc(l.a.name)}</b></p><p>${esc(L.name)}${loop ? `, towards ${esc(NET.nodes[l.stops[1]].name)}` : `, towards ${esc(end)}`}</p><small>About every ${peak ? L.peak : L.off} min</small>${list}<p>Get off at ${badge(l.b.node.st.codes.find(c => c.startsWith(l.line)) || l.b.node.st.codes[0])} <b>${esc(l.b.name)}</b></p></div><time>${mins(l.min)}</time></div>`;
    }).join('');
    return `<div class="dm-card dm-title"><button type="button" class="dm-ib" data-dm="close" aria-label="Back to routes">${ic('back')}</button><div><b>${mins(t.min)}</b><small>arrive ${clock(t.min)} · ${t.changes ? t.changes + (t.changes > 1 ? ' changes' : ' change') : 'no changes'} · walk ${dist(t.walk)}</small></div>${saveRouteBtn()}</div><div class="dm-card">${steps}<div class="dm-step">${ic('pin')}<p><b>${esc(S.to.name)}</b></p></div></div>`;
  }

  /* ---------- actions ---------- */
  async function go() {
    S.trips = S.trip = S.road = null; S.err = ''; S.stop = S.svc = null; if (!(S.from && S.to)) { drawList(); showPath(); return; }
    const token = ++S.token; S.busy = true; drawList(); showPath();
    try {
      if (metres(S.from.lat, S.from.lng, S.to.lat, S.to.lng) < 30) throw new Error('Your start and destination are the same place.');
      if (S.mode === 'transit') { const net = await loadNet(); if (token !== S.token) return; S.trips = plan(net, S.from, S.to); }
      else { const r = await road(S.mode, S.from, S.to); if (token !== S.token) return; S.road = r; }
    } catch (e) { if (token !== S.token) return; S.err = e.name === 'TimeoutError' || e instanceof TypeError ? 'Could not load directions. Check your connection and try again.' : e.message; }
    S.busy = false; if (!root?.isConnected || S.tab !== 'dir') return; drawList(); showPath();
  }
  function setPlace(k, p) {
    S[k] = { kind: p.kind, name: p.name, sub: p.sub || '', lat: p.lat, lng: p.lng, id: p.id }; S.field = ''; S.q = ''; S.pick = '';
    if (p.kind !== 'me') store.set(RECENT_KEY, [S[k], ...store.get(RECENT_KEY, []).filter(r => r.name !== p.name || r.sub !== S[k].sub)].slice(0, 6));
    document.activeElement?.blur?.(); drawTop(); hint(); void go();
    if (k === 'from' && !S.to) $('#dm-to')?.focus();
  }
  async function openStop(code) {
    S.stop = code; S.svc = null; S.arr = times.get(code)?.v || null; S.arrErr = ''; drawList(); showStops();
    const n = NET?.nodes[NET.idx.get(code)]; if (n && map) map.setView([n.lat, n.lng], Math.max(17, map.getZoom()));
    $('.dm-list').scrollTop = 0; await refreshLive();
  }
  /* between two readings: count down, and say how old the last one is */
  function countDown() {
    root.querySelectorAll('.dm-eta [data-t]').forEach(e => { const t = leftText({ t: +e.dataset.t, live: 'guess' in e.dataset ? false : true }); if (e.textContent !== t) e.textContent = t; });
    const a = root.querySelector('[data-ago]'), at = times.get(S.stop)?.at; if (a && at) { const s = Math.round((Date.now() - at) / 1000), t = s < 45 ? 'Updated just now.' : `Updated ${Math.max(1, Math.round(s / 60))} min ago. Check your connection.`; if (a.textContent !== t) a.textContent = t; }
  }
  async function refreshLive() {
    const codes = S.stop && !S.svc ? [S.stop] : S.tab === 'saved' && !S.svc ? [...new Set(saved().buses.map(b => b.stop))].slice(0, 6) : S.tab === 'dir' && S.trip ? S.trip.legs.filter(l => l.type === 'bus').slice(0, 1).map(l => l.a.node.code) : [];
    if (!codes.length) return;
    const was = S.stop, res = await Promise.allSettled(codes.map(arrivals));
    if (!root?.isConnected || was !== S.stop) return;
    if (S.stop) { if (res[0].status === 'fulfilled') { S.arr = res[0].value; S.arrErr = ''; } else if (!S.arr) S.arrErr = 'Live bus times are not available right now. Try again soon.'; }
    else codes.forEach((c, i) => { if (res[i].status === 'rejected' && !times.has(c)) times.set(c, { at: Date.now(), v: [] }); });
    const open = [...root.querySelectorAll('.dm-list details')].map(d => d.open), y = $('.dm-list').scrollTop, foc = document.activeElement?.dataset?.dm ? [document.activeElement.dataset.dm, document.activeElement.dataset.v] : null;
    drawList(); countDown();
    root.querySelectorAll('.dm-list details').forEach((d, i) => { d.open = !!open[i]; }); $('.dm-list').scrollTop = y;
    if (foc) [...root.querySelectorAll('.dm-list [data-dm]')].find(b => b.dataset.dm === foc[0] && b.dataset.v === foc[1])?.focus({ preventScroll: true });
  }
  async function openTrip(t) {
    S.trip = t; drawList(); showPath(); $('.dm-list').scrollTop = 0; void refreshLive();
    for (const l of t.legs) if (l.type === 'walk' && !l.path) { try { const p = await road('walk', l.a, l.b); if (p.m < l.m * 4 + 300) l.path = p; } catch { /* keep the straight line */ } if (S.trip !== t || !root?.isConnected) return; }
    drawList(); showPath(true);
  }
  const DO = {
    tab(v) { S.tab = v; S.stop = S.svc = null; S.field = ''; S.pick = ''; S.err = ''; S.st = null; draw(); if (v === 'near' && !S.me) DO.locate(); },
    mode(v) { S.mode = v; drawTop(); void go(); },
    clear(v) { S[v] = null; S.trips = S.trip = S.road = null; drawTop(); showPath(); $('#dm-' + v).focus(); },
    swap() { [S.from, S.to] = [S.to, S.from]; S.field = ''; drawTop(); void go(); },
    hit(v) { const p = S.hits[+v]; if (p) setPlace(S.field || 'to', p); },
    async useme() { const k = S.field; S.err = ''; try { setPlace(k, await locate()); } catch (e) { S.err = e.message; drawList(); } },
    pick() { S.pick = S.field || 'to'; S.field = ''; drawList(); hint(); setTimeout(() => map?.invalidateSize(), 50); },
    trip(v) { void openTrip(S.trips[+v]); },
    close() { if (S.svc) { const back = S.svc.stop; S.svc = null; if (back) { void openStop(back); return; } } else if (S.stop) S.stop = null; else S.trip = null; drawList(); showPath(); showStops(); },
    stop(v) { void openStop(v); },
    svc(v, b) { const stop = b.dataset.stop || '', rs = NET.svcs[v]?.routes; if (!rs) return; S.svc = { no: v, stop, dir: Math.max(0, rs.findIndex(r => r.includes(stop) && r.at(-1) !== stop)) }; drawList(); $('.dm-list').scrollTop = 0; void showSvc(); },
    dir() { S.svc.dir = 1 - S.svc.dir; drawList(); void showSvc(); },
    async locate() { S.err = ''; S.find = ''; S.stop = S.svc = null; drawTop(); try { const m = await locate(); map?.setView([m.lat, m.lng], 17); S.follow = true; } catch (e) { S.err = e.message; } if (S.tab !== 'rail') drawList(); },
    here(v) { const n = NET.nodes[NET.idx.get(S.stop)]; S.tab = 'dir'; S.stop = null; draw(); setPlace(v, { kind: 'stop', name: n.name, sub: n.code + ' · ' + n.road, lat: n.lat, lng: n.lng, id: n.code }); if (v === 'to' && !S.from) $('#dm-from').focus(); },
    sthere(v) { const s = ST.find(x => x.id === S.st); S.tab = 'dir'; S.st = null; draw(); setPlace(v, { kind: 'mrt', name: s.name, sub: s.codes.join(' · '), lat: s.lat, lng: s.lng, id: s.id }); if (v === 'to' && !S.from) $('#dm-from').focus(); },
    ststop(v) { S.tab = 'near'; S.st = null; draw(); void openStop(v); },
    savestop() { const v = saved(), i = v.stops.indexOf(S.stop); if (i >= 0) v.stops.splice(i, 1); else v.stops.unshift(S.stop); save(v); drawList(); },
    savebus(no, b) { const v = saved(), stop = b.dataset.stop, i = v.buses.findIndex(x => x.no === no && x.stop === stop); if (i >= 0) v.buses.splice(i, 1); else v.buses.push({ no, stop }); save(v); drawList(); },
    saveroute() { const v = saved(), i = v.routes.findIndex(sameRoute); if (i >= 0) v.routes.splice(i, 1); else v.routes.unshift({ from: S.from, to: S.to }); save(v); drawList(); },
    delroute(i) { const v = saved(); v.routes.splice(+i, 1); save(v); drawList(); },
    async route(i) { const r = saved().routes[+i]; S.tab = 'dir'; S.from = r.from; S.to = r.to; S.mode = 'transit'; if (r.from.kind === 'me') { try { S.from = await locate(); } catch { /* use the saved spot */ } } draw(); void go(); },
    style(v) { store.set('amlq-mrt-style', v); S.st = null; draw(); },
    theme() { S.theme = railDark() ? 'light' : 'dark'; void drawMap(); },
    png() { void savePng(); },
    zin() { zoomRail(1.35); }, zout() { zoomRail(1 / 1.35); }, zfit() { S.z = 1; S.x = S.y = 0; placeRail(); },
    stclose() { S.st = null; stCard(); },
    unpick() { S.pick = ''; hint(); drawList(); },
    retry() { if (!NET) startNet(); else void go(); }
  };
  function onClick(e) { const b = e.target.closest('[data-dm]'); if (b && root.contains(b)) DO[b.dataset.dm]?.(b.dataset.v, b); }
  let wait = 0;
  function onInput(e) {
    const el = e.target;
    if (el.dataset.f) {
      S.q = el.value.trim(); S.field = el.dataset.f; S.err = ''; S.hits = localHits(S.q).slice(0, 6); S.busy = !!S.q; clearTimeout(wait);
      const q = S.q, token = ++S.token; drawList();
      if (q.length < 3) { S.busy = false; drawList(); return; }
      wait = setTimeout(async () => { let more = []; try { more = await placeHits(q); } catch { /* offline: stops and stations still work */ } if (token !== S.token || S.q !== q) return; S.busy = false; const base = localHits(q); S.hits = [...base.slice(0, 4), ...more, ...base.slice(4, 8)]; drawList(); }, 350);
    } else if ('find' in el.dataset) {
      if (S.tab === 'rail') { const v = el.value.trim().toLowerCase(), s = ST.find(x => x.name.toLowerCase() === v || x.codes.some(c => c.toLowerCase() === v)); if (s) pickStation(s.id, true); return; }
      S.find = el.value; S.stop = S.svc = null; drawList();
    }
  }

  /* ---------- street map ---------- */
  let leaf = null;
  function leaflet() {
    if (window.L?.map) return Promise.resolve();
    return leaf ||= new Promise((res, rej) => {
      const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; document.head.append(c);
      const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'; s.integrity = 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH'; s.crossOrigin = 'anonymous'; s.onload = res; s.onerror = () => { leaf = null; rej(new Error('map')); }; document.head.append(s);
    });
  }
  async function drawMap() {
    const box = $('.dm-map');
    if (S.tab === 'rail') { if (map) { map.remove(); map = null; } stopLive(); if (window.mrtClassic) window.mrtClassic(box); else drawRail(box); return; }
    if (map && box.querySelector('.dm-lf')) { setTimeout(() => map?.invalidateSize(), 30); showPath(); showStops(); hint(); return; }
    box.innerHTML = '<div class="dm-lf"></div>';
    try { await leaflet(); } catch { box.innerHTML = '<p class="dm-note" style="padding:16px">The map needs an internet connection. Routes still work below.</p>'; return; }
    if (!root?.isConnected || S.tab === 'rail' || map || !box.isConnected) return;
    const L = window.L;
    map = L.map(box.querySelector('.dm-lf'), { zoomControl: false, minZoom: 11, maxZoom: 19, maxBounds: [[1.1, 103.5], [1.55, 104.2]] }).setView([1.352, 103.82], 12);
    /* sharp screens: OneMap's high-density tiles, one zoom level deeper at half size */
    const sharp = window.devicePixelRatio > 1.25;
    L.tileLayer(`https://www.onemap.gov.sg/maps/tiles/${isDark() ? 'Night' : 'Default'}${sharp ? '_HD' : ''}/{z}/{x}/{y}.png`, { ...(sharp ? { tileSize: 128, zoomOffset: 1 } : {}), bounds: [[1.15, 103.55], [1.49, 104.45]], minZoom: 11, maxZoom: 19, attribution: '<a href="https://www.onemap.gov.sg/" target="_blank" rel="noopener">OneMap</a> © contributors · <a href="https://www.sla.gov.sg/" target="_blank" rel="noopener">SLA</a> · © OpenStreetMap' }).addTo(map);
    map.attributionControl.setPrefix('');
    layer = L.layerGroup().addTo(map); pins = L.layerGroup().addTo(map); meDot = null;
    map.on('moveend', showStops); map.on('dragstart', () => { S.follow = false; });
    map.on('click', e => { if (S.pick) setPlace(S.pick, { kind: 'pin', name: 'Pinned place', sub: e.latlng.lat.toFixed(4) + ', ' + e.latlng.lng.toFixed(4), lat: e.latlng.lat, lng: e.latlng.lng }); });
    box.insertAdjacentHTML('beforeend', `<div class="dm-fl t"><button type="button" data-dm="locate" aria-label="My location">${ic('gps')}</button></div>`);
    showMe(); showPath(); showStops(); hint(); if (S.live) startLive();
  }
  function hint() { const box = $('.dm-map'); box?.querySelector('.dm-hint')?.remove(); if (S.pick) box?.insertAdjacentHTML('beforeend', `<button type="button" class="dm-hint" data-dm="unpick" style="border:0">Tap the map to set your ${S.pick === 'from' ? 'start' : 'destination'} · Cancel</button>`); }
  const pin = (cls, i) => window.L.divIcon({ className: '', html: `<span class="dm-pin ${cls}">${ic(i)}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] });
  function showMe() {
    if (!map || !S.me) return;
    const at = [S.me.lat, S.me.lng];
    if (meDot) meDot.setLatLng(at);
    else meDot = window.L.marker(at, { icon: window.L.divIcon({ className: '', html: '<div class="dm-me"><svg class="dm-cone" viewBox="0 0 100 100" aria-hidden="true" hidden><defs><radialGradient id="dm-cg"><stop offset=".15" stop-color="#2f7bff" stop-opacity=".85"/><stop offset="1" stop-color="#2f7bff" stop-opacity="0"/></radialGradient></defs><path d="M50 50L22 4A54 54 0 0 1 78 4Z" fill="url(#dm-cg)"/><path d="M50 26l8 13H42z" fill="#2f7bff" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg><div class="dm-medot"></div></div>', iconSize: [100, 100], iconAnchor: [50, 50] }), interactive: false, zIndexOffset: 1000 }).addTo(map);
    turn();
  }

  /* live location: the dot follows you and the arrow shows where the phone points */
  let watch = null, facing = null, shown = 0, compass = false;
  function turn() {
    const cone = meDot?.getElement()?.querySelector('.dm-cone'); if (!cone || facing == null) return;
    shown += ((facing - shown) % 360 + 540) % 360 - 180; /* the short way round */
    cone.removeAttribute('hidden'); cone.style.transform = `rotate(${shown}deg)`;
  }
  function onTurn(e) {
    if (!root?.isConnected) { stopLive(); return; }
    const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (h == null || Number.isNaN(h)) return;
    const next = (h + (screen.orientation?.angle ?? 0) + 360) % 360; compass = true;
    if (facing != null && Math.abs(((next - facing) % 360 + 540) % 360 - 180) < 2) return;
    facing = next; turn();
  }
  function askCompass() { /* iPhone only gives the compass after a tap and a yes */
    const D = window.DeviceOrientationEvent; if (D?.requestPermission) D.requestPermission().then(r => { if (r === 'granted') startLive(); }, () => {});
  }
  function startLive() {
    S.live = true;
    window.addEventListener('deviceorientationabsolute', onTurn); window.addEventListener('deviceorientation', onTurn);
    if (watch != null || !navigator.geolocation) return;
    watch = navigator.geolocation.watchPosition(p => {
      if (!root?.isConnected) { stopLive(); return; }
      const c = p.coords; S.me = { ...S.me, kind: 'me', name: 'My location', sub: '', lat: c.latitude, lng: c.longitude };
      if (!compass && c.heading != null && !Number.isNaN(c.heading) && c.speed > 0.7) facing = c.heading;
      showMe(); if (S.follow && map) map.panTo([c.latitude, c.longitude]);
    }, () => {}, { enableHighAccuracy: true, maximumAge: 2000 });
  }
  function stopLive() {
    if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; compass = false; facing = null;
    window.removeEventListener('deviceorientationabsolute', onTurn); window.removeEventListener('deviceorientation', onTurn);
  }
  function showStops() {
    if (!map || !pins) return; pins.clearLayers(); if (!NET || S.svc || S.trip || (map.getZoom() < 16 && !S.stop)) return;
    const b = map.getBounds().pad(0.1); let k = 0;
    for (const n of NET.nodes) { if (n.kind !== 'stop' || !b.contains([n.lat, n.lng])) continue; if (map.getZoom() < 16 && n.code !== S.stop) continue; if (++k > 180) break; window.L.marker([n.lat, n.lng], { icon: pin(n.code === S.stop ? 'sel' : '', 'bus'), title: n.name, alt: 'Bus stop ' + n.name, zIndexOffset: n.code === S.stop ? 500 : 0 }).on('click', () => { if (S.pick) { setPlace(S.pick, { kind: 'stop', name: n.name, sub: n.code + ' · ' + n.road, lat: n.lat, lng: n.lng, id: n.code }); return; } if (S.tab === 'dir') { S.tab = 'near'; draw(); } void openStop(n.code); }).addTo(pins); }
  }
  function decode(str) { let i = 0, la = 0, ln = 0; const out = []; const num = () => { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < str.length) { la += num(); ln += num(); out.push([la / 1e5, ln / 1e5]); } return out; }
  const nearest = (P, p, from = 0) => { let b = from, d = Infinity; for (let i = from; i < P.length; i++) { const m = metres(P[i][0], P[i][1], p.lat, p.lng); if (m < d - 1) { d = m; b = i; } } return [b, d]; };
  function cut(P, pts) { // follow the route stop by stop so loops stay in order
    let at = nearest(P, pts[0])[0]; const first = at, near = pts.slice(1).map(p => { let b = at, d = Infinity, far = 0; for (let i = at; i < P.length && far < 60000; i++) { const m = metres(P[i][0], P[i][1], p.lat, p.lng); if (m < d) { d = m; b = i; } else if (d < 40 && m > 400) break; } at = b; return b; });
    const end = near.at(-1); return end > first ? P.slice(first, end + 1) : pts.map(p => [p.lat, p.lng]);
  }
  function railPath(pts) {
    const out = [[pts[0].lat, pts[0].lng]];
    for (let k = 1; k < pts.length; k++) {
      let best = null, bd = 260;
      for (const g of RAIL_LINES) for (const P of g) { const [i, a] = nearest(P, pts[k - 1]), [j, b] = nearest(P, pts[k]); if (a + b < bd && i !== j) { bd = a + b; best = [P, i, j]; } }
      if (best) { const [P, i, j] = best, direct = i < j ? P.slice(i, j + 1) : P.slice(j, i + 1).reverse(), ring = metres(...P[0], ...P.at(-1)) < 60 ? (i < j ? [...P.slice(0, i + 1).reverse(), ...P.slice(j).reverse()] : [...P.slice(i), ...P.slice(0, j + 1)]) : null; const len = Q => Q.reduce((s, q, x) => x ? s + metres(...Q[x - 1], ...q) : 0, 0); out.push(...(ring && len(ring) < len(direct) ? ring : direct)); }
      out.push([pts[k].lat, pts[k].lng]);
    }
    return out;
  }
  async function showPath(keep) {
    if (!map || !layer) return; const L = window.L, token = (showPath.n = (showPath.n || 0) + 1);
    if (S.svc) return;
    const t = S.trip || S.trips?.[0], draws = [];
    if (S.tab === 'dir' && t) {
      let sh = null; if (t.legs.some(l => l.type === 'bus')) { try { sh = await shapes(); } catch { /* straight lines */ } if (token !== showPath.n || !map) return; }
      for (const l of t.legs) {
        if (l.type === 'walk') draws.push([l.path?.line || [[l.a.lat, l.a.lng], [l.b.lat, l.b.lng]], { color: isDark() ? '#c9d1e6' : '#4a5570', weight: 5, dashArray: '1 9' }]);
        else { const pts = l.stops.map(i => NET.nodes[i]), enc = sh?.[l.line]?.[l.dir]; draws.push([l.type === 'rail' ? railPath(pts) : enc ? cut(decode(enc), pts) : pts.map(p => [p.lat, p.lng]), { color: l.type === 'rail' ? LINES[l.line].color : '#22a652', weight: 6 }]); }
      }
    } else if (S.tab === 'dir' && S.road) draws.push([S.road.line, { color: '#2f7bff', weight: 6 }]);
    layer.clearLayers();
    draws.forEach(([p, o]) => { if (!o.dashArray) L.polyline(p, { color: isDark() ? '#0b1020' : '#fff', weight: o.weight + 4, opacity: 0.8 }).addTo(layer); L.polyline(p, { lineCap: 'round', ...o }).addTo(layer); });
    if (S.tab === 'dir' && t) t.legs.forEach(l => { if (l.type !== 'walk') [l.a, l.b].forEach(p => L.circleMarker([p.lat, p.lng], { radius: 6, color: '#fff', weight: 2.5, fillColor: l.type === 'rail' ? LINES[l.line].color : '#1f7a3d', fillOpacity: 1 }).bindTooltip(esc(p.name)).addTo(layer)); });
    if (S.tab === 'dir') { if (S.from && S.from.kind !== 'me') L.marker([S.from.lat, S.from.lng], { icon: pin('a', 'pin'), title: S.from.name }).addTo(layer); if (S.to) L.marker([S.to.lat, S.to.lng], { icon: pin('b', 'pin'), title: S.to.name }).addTo(layer); }
    if (!keep && S.tab === 'dir') { map.invalidateSize(); const all = draws.flatMap(d => d[0]); if (all.length) map.fitBounds(all, { padding: [36, 36], maxZoom: 17 }); else { const p = S.to || S.from; if (p) map.setView([p.lat, p.lng], 16); } }
    showStops();
  }
  async function showSvc() {
    if (!map || !S.svc) return; const L = window.L, { no, dir } = S.svc, seq = NET.svcs[no].routes[dir].map(c => NET.nodes[NET.idx.get(c)]).filter(Boolean); let P = seq.map(n => [n.lat, n.lng]);
    try { const e = (await shapes())[no]?.[dir]; if (e) P = decode(e); } catch { /* straight lines */ }
    if (!map || S.svc?.no !== no || S.svc.dir !== dir) return;
    layer.clearLayers(); pins.clearLayers(); L.polyline(P, { color: '#22a652', weight: 5 }).addTo(layer);
    seq.forEach(n => L.circleMarker([n.lat, n.lng], { radius: 5, color: '#fff', weight: 2, fillColor: '#1f7a3d', fillOpacity: 1 }).bindTooltip(esc(n.name)).on('click', () => openStop(n.code)).addTo(layer));
    map.fitBounds(P, { padding: [30, 30] });
  }

  /* ---------- rail map: our own drawing, laid out from a few corner points per line ---------- */
  const VB = [-10, -110, 1780, 1310];
  const RING = { CC15: 0, CC14: 17, CC13: 34, CC12: 47, CC11: 58, CC10: 70, CC9: 84, CC8: 95, CC7: 105, CC6: 115, CC5: 124.5, CC4: 134, CC34: 149, CC33: 167.2, CC32: 180, CC31: 192, CC30: 204, CC29: 216, CC28: 227, CC27: 237, CC26: 247, CC25: 256, CC24: 265, CC23: 274, CC22: 283, CC21: 294, CC20: 305, CC19: 316, CC17: 333, CC16: 347 };
  const SEG = [
    ['NS1 NS2 NS3 NS4', '300,559 300,300'], ['NS4 NS5 NS7', '300,300 300,150'], ['NS7 NS8 NS9', '300,150 300,130 350,80 520,80'], ['NS9 NS10 NS11 NS12', '520,80 770,80'], ['NS12 NS13 NS14 NS15 NS16 NS17', '770,80 810,80 850,120 850,280'],
    ['NS17 NS18 NS19 NS20 NS21 NS22', '850,280 850,420 720,550'], ['NS22 NS23 NS24', '720,550 720,575 810,665'], ['NS24 NS25', '810,665 930,785 930,800'], ['NS25 NS26 NS27 NS28', '930,800 930,870 930,991 930,1062', 1],
    ['EW33 EW32 EW31 EW30 EW29 EW28 EW27 EW26 EW25 EW24', '70,250 70,500 129,559 300,559'], ['EW24 EW23 EW22 EW21', '300,559 499,559'], ['EW21 EW20 EW19 EW18 EW17 EW16', '499,559 700,760'], ['EW16 EW15 EW14', '700,760 810,870 930,870'], ['EW14 EW13 EW12', '930,870 930,800 1010,720', 1],
    ['EW12 EW11 EW10 EW9 EW8', '1010,720 1128,602 1208,602'], ['EW8 EW7 EW6 EW5 EW4', '1208,602 1450,602'], ['EW4 EW3 EW2', '1450,602 1540,512 1540,447'], ['EW2 EW1', '1540,447 1540,375'], ['EW4 CG1 CG2', '1450,602 1620,602 1705,602', 1],
    ['NE1 NE3', '638,931 638,822 700,760'], ['NE3 NE4 NE5 NE6', '700,760 795,665 810,665'], ['NE6 NE7', '810,665 828,647 828,592 840,580'], ['NE7 NE8 NE9 NE10 NE11 NE12', '840,580 1051,342'], ['NE12 NE13 NE14 NE15 NE16 NE17 NE18', '1051,342 1351,42'],
    ['CC1 CC2 CC3 CC4', '810,665 870,665 1095,890 1109,890'],
    ['DT1 DT2 DT3 DT4 DT5 DT6 DT7 DT8 DT9', '400,215 400,321 460,381 600,381'], ['DT9 DT10', '600,381 671,381'], ['DT10 DT11', '671,381 765,475 765,505'], ['DT11 DT12', '765,505 840,580'], ['DT12 DT13', '840,580 942,682'], ['DT13 DT14', '942,682 980,720 1010,720'], ['DT14 DT15', '1010,720 1109,819 1109,890'], ['DT15 DT16', '1109,890 1062,902 1035,949'],
    ['DT16 DT17', '1035,949 1010,920 985,920'], ['DT17 DT18 DT19', '985,920 810,920 735,845 735,725'], ['DT19 DT20', '735,725 735,672'], ['DT20 DT21', '735,672 735,650 755,630 868,630'], ['DT21 DT22 DT23 DT24 DT25 DT26', '868,630 920,630 1033,517 1188,517'], ['DT26 DT27 DT28 DT29 DT30 DT31 DT32', '1188,517 1420,517 1490,447 1540,447'], ['DT32 DT33 DT34 DT35', '1540,447 1590,447 1620,477 1620,602'],
    ['TE1 TE2', '480,40 520,80'], ['TE2 TE3 TE4 TE5 TE6 TE7 TE8 TE9', '520,80 687,247 687,319'], ['TE9 TE11', '687,319 671,335 671,381'], ['TE11 TE12 TE13 TE14', '671,381 671,501 720,550'], ['TE14 TE15 TE16', '720,550 700,570 700,701'], ['TE16 TE17', '700,701 700,760'], ['TE17 TE18 TE19 TE20', '700,760 700,850 810,960 900,960 930,991'], ['TE20 TE22', '930,991 1060,991'], ['TE22 TE23 TE24 TE25 TE26 TE27 TE28 TE29', '1060,991 1150,991 1440,701'],
    ['BP1 BP2 BP3 BP4 BP5 BP6', '300,300 335,300 335,235 355,215 400,215']
  ];
  const LOOP = [['BP', 7, 13, '400,215 400,186', 350, 110, 455, 186], ['SW', 1, 8, '1251,142 1150,142', 1035, 48, 1150, 166], ['SE', 1, 5, '1251,142 1395,142 1395,192', 1340, 192, 1450, 284], ['PW', 1, 7, '1301,92 1262,53 1262,20', 1176, -66, 1262, 46], ['PE', 1, 7, '1301,92 1372,92 1402,62', 1402, -30, 1512, 88]];
  const LP = {}; // label sides that differ from the default: t b l r, tl tr bl br, 2 = two rows
  'l:NS2,NS3,NS4,NS5,NS7,TE8,TE12,TE13,TE15,TE16,DT5,DT20;b:NS1,NS11,EW6,EW4,CC16,BP2,TE23,DT27;t:NS8,NS10,NS12,CC19,EW5,EW7,DT21,NE18,BP5,BP11,BP12,EW22;r:NS21,NS22,NS28,NS26,BP3,BP4,DT2,DT3,DT4,DT33,DT34,NE4,DT13;tl:DT30,DT31;tr:CC10,EW2,NS23,EW20;bl:EW21,DT10,EW17,EW18,EW19,NE3,TE18,TE3,TE4,TE5,TE6,TE7;br:EW3;br2:NS27,CC9;r2:NS25'.split(';').forEach(g => { const [k, v] = g.split(':'); v.split(',').forEach(c => { LP[c] = k; }); });
  let GEO = null;
  function rounded(p, r = 16) {
    let d = `M${p[0]}`;
    for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la / 2, lb / 2); d += `L${b[0] + (a[0] - b[0]) * k / la} ${b[1] + (a[1] - b[1]) * k / la}Q${b} ${b[0] + (c[0] - b[0]) * k / lb} ${b[1] + (c[1] - b[1]) * k / lb}`; }
    return d + `L${p.at(-1)}`;
  }
  function spread(p, n) {
    const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return f => { const t = f * L.at(-1); let i = 1; while (i < L.length - 1 && L[i] < t) i++; const u = (t - L[i - 1]) / (L[i] - L[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u, p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]]; };
  }
  function layout() {
    if (GEO) return GEO;
    const pos = new Map(), paths = [], P = s => s.split(' ').map(v => v.split(',').map(Number));
    const put = (code, x, y, lp) => { const s = byCode.get(code); if (s && !pos.has(s.id)) pos.set(s.id, { x, y, lp: LP[code] || s.codes.map(c => LP[c]).find(Boolean) || lp }); };
    const side = (dx, dy, k) => Math.abs(dy) < 4 ? (k % 2 ? 'b' : 't') : Math.abs(dx) < 4 ? 'r' : dx * dy > 0 ? 'tr' : 'br';
    for (const [c, a] of Object.entries(RING)) { const r = a * Math.PI / 180; put(c, 850 + 360 * Math.sin(r), 640 - 360 * Math.cos(r), a < 25 || a > 340 ? 't' : a < 160 ? 'r' : a < 205 ? 'b' : 'l'); }
    for (const [codes, pts, corner] of SEG) { const p = P(pts), c = codes.split(' '), at = spread(p); paths.push([c.at(-1).replace(/\d+/, ''), rounded(p)]); c.forEach((k, i) => { const [x, y, dx, dy] = corner ? [...p[i], 0, 1] : at(i / (c.length - 1)); put(k, x, y, side(dx, dy, i)); }); }
    for (const [k, a, b, link, x1, y1, x2, y2] of LOOP) {
      const p = [[x1, (y1 + y2) / 2], [x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, (y1 + y2) / 2]], at = spread(p), n = b - a + 1;
      paths.push([k, rounded(P(link))], [k, `M${x1 + 14} ${y1}H${x2 - 14}Q${x2} ${y1} ${x2} ${y1 + 14}V${y2 - 14}Q${x2} ${y2} ${x2 - 14} ${y2}H${x1 + 14}Q${x1} ${y2} ${x1} ${y2 - 14}V${y1 + 14}Q${x1} ${y1} ${x1 + 14} ${y1}Z`]);
      for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n); put(k + (a + i), x, y, x - x1 < 2 ? 'l' : x2 - x < 2 ? 'r' : y - y1 < 2 ? 't' : 'b'); }
    }
    return GEO = { pos, paths };
  }
  function railSVG(dark, view = '') {
    const { pos, paths } = layout(), c = dark ? { land: '#12161d', ink: '#eef1f8', mut: '#a4adbf' } : { land: '#ffffff', ink: '#14181f', mut: '#5b6472' };
    const font = 'font-family="Inter,Arial,sans-serif"', col = k => LINES[k].color, box = (code, x, y, first, last) => { const k = code.replace(/\d.*/, ''), n = code.slice(k.length); return `<path d="${pill(x, y, first, last)}" fill="${col(k)}"/><text x="${x + 15}" y="${y + 11.3}" text-anchor="middle" font-size="9" font-weight="700" fill="${k === 'CC' ? '#241600' : '#fff'}">${k} ${n}</text>`; };
    const pill = (x, y, a, b) => { const l = a ? 5 : 0, r = b ? 5 : 0; return `M${x + l} ${y}H${x + 30 - r}q${r} 0 ${r} ${r}V${y + 16 - r}q0 ${r} ${-r} ${r}H${x + l}q${-l} 0 ${-l} ${-l}V${y + l}q0 ${-l} ${l} ${-l}Z`; };
    let names = '', lines = `<circle cx="850" cy="640" r="360" fill="none" stroke="${col('CC')}" stroke-width="6"/>`, st = '';
    for (const [k, d] of paths) lines += `<path d="${d}" fill="none" stroke="${col(k)}" stroke-width="${'BPSWSEPWPE'.includes(k) ? 3.5 : 6}" stroke-linecap="round"/>`;
    for (const s of ST) {
      const p = pos.get(s.id); if (!p) continue;
      const small = 'BPSWSEPWPE'.includes(s.codes[0].replace(/\d.*/, '')) && s.codes.length < 2, codes = s.codes.filter(q => q !== 'BP1' && q !== 'BP6'), w = small ? 0 : codes.length * 15, big = codes.length > 1, fs = small ? 9.5 : big ? 13.5 : 12;
      const words = s.name.split(' '), two = (p.lp.endsWith('2') || (/^[tb]$/.test(p.lp) && s.name.length > 9)) && words.length > 1, half = Math.ceil(words.length / 2), rows = two ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [s.name], hw = small ? 6 : w, lh = fs * 1.05;
      const lp = p.lp.replace('2', ''), v = lp[0], h = lp.length > 1 ? lp[1] : /[lr]/.test(v) ? v : '', x = p.x + (h === 'r' ? (lp.length > 1 && !small ? hw - 6 : hw + 5) : h === 'l' ? -(lp.length > 1 && !small ? hw - 6 : hw + 5) : 0), y = v === 't' ? p.y - 12 - (rows.length - 1) * lh : v === 'b' ? p.y + 10 + fs * 0.85 : p.y + fs * 0.35 - (rows.length - 1) * lh / 2, an = h === 'r' ? 'start' : h === 'l' ? 'end' : 'middle';
      st += `<g class="s" data-st="${s.id}"><circle cx="${p.x}" cy="${p.y}" r="20" fill="transparent"/>${small ? `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="${c.land}" stroke="${col('BP')}" stroke-width="2.5"/>` : codes.map((q, i) => box(q, p.x - w + i * 30, p.y - 8, !i, i === codes.length - 1)).join('')}</g>`;
      names += `<g class="s" data-st="${s.id}">${rows.map((r, i) => `<text x="${x}" y="${y + i * lh}" text-anchor="${an}" font-size="${fs}" font-weight="${big ? 700 : 500}" fill="${c.ink}" stroke="${c.land}" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke">${esc(r)}</text>`).join('')}</g>`;
    }
    const key = [['NS', 'North South'], ['EW', 'East West'], ['NE', 'North East'], ['CC', 'Circle'], ['DT', 'Downtown'], ['TE', 'Thomson-East Coast'], ['BP', 'LRT']];
    return `<svg xmlns="http://www.w3.org/2000/svg" class="dm-svg" viewBox="${VB.join(' ')}" ${font} role="img" aria-label="Singapore MRT and LRT map. Station data from LTA. Not to scale."><rect x="-4000" y="-4000" width="10000" height="10000" fill="${c.land}"/><g class="v" ${view}>
      ${lines}${st}${names}
      ${key.map(([k, n], i) => `<rect x="${50 + i * 240}" y="1150" width="34" height="18" rx="5" fill="${col(k)}"/><text x="${67 + i * 240}" y="1163" text-anchor="middle" font-size="11" font-weight="700" fill="${k === 'CC' ? '#241600' : '#fff'}">${k === 'BP' ? 'LRT' : k}</text><text x="${92 + i * 240}" y="1164.5" font-size="15" fill="${c.ink}">${n}${k === 'BP' ? '' : ' Line'}</text>`).join('')}</g></svg>`;
  }
  /* the LTA drawing for the Classic panel: same search, zoom and Go to, only the map changes (owner: keep the layout the same) */
  window.mrtLta = {
    on: () => style() === 'lta',
    VB,
    map(dark) { const v = railSVG(dark); return { land: dark ? '#12161d' : '#ffffff', g: v.slice(v.indexOf('<g class="v"'), v.lastIndexOf('</svg>')).replace('<g class="v"', '<g class="lta"') }; },
    nameOf: id => ST.find(s => s.id === id)?.name || '',
    posOf(name) { const n = String(name).toLowerCase(), s = ST.find(x => x.name.toLowerCase() === n); return s ? layout().pos.get(s.id) : null; }
  };
  const railDark = () => (S.theme ||= isDark() ? 'dark' : 'light') === 'dark';
  function drawRail(box) {
    box.innerHTML = railSVG(railDark()) + `<div class="dm-fl t"><button type="button" data-dm="zin" aria-label="Zoom in">${ic('plus')}</button><button type="button" data-dm="zout" aria-label="Zoom out">${ic('minus')}</button><button type="button" data-dm="zfit" aria-label="Show whole map">${ic('fit')}</button></div>`;
    const svg = box.querySelector('svg'), pts = new Map(); let moved = 0, last = null;
    if (S.z === 1 && box.clientWidth < 700) { S.z = 2.6; centre(850, 640); }
    placeRail();
    const mid = () => { const a = [...pts.values()]; return { x: a.reduce((s, p) => s + p.x, 0) / a.length, y: a.reduce((s, p) => s + p.y, 0) / a.length, d: a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 }; };
    svg.addEventListener('pointerdown', e => { if (!pts.size) moved = 0; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = mid(); });
    const move = e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const m = mid(), k = unit(svg); moved += Math.abs(m.x - last.x) + Math.abs(m.y - last.y); if (moved > 6 && !svg.hasPointerCapture(e.pointerId)) { try { svg.setPointerCapture(e.pointerId); } catch { /* gone */ } } S.x += (m.x - last.x) * k; S.y += (m.y - last.y) * k; if (m.d && last.d) { moved += 9; zoomAt(m.d / last.d, m.x, m.y); } last = m; placeRail(); };
    const up = e => { pts.delete(e.pointerId); last = pts.size ? mid() : null; };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); svg.addEventListener('pointerleave', e => { if (!svg.hasPointerCapture(e.pointerId)) up(e); });
    svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); placeRail(); }, { passive: false });
    svg.addEventListener('click', e => { if (moved > 6) return; const g = e.target.closest('.s'); if (g) pickStation(g.dataset.st); else if (S.st) DO.stclose(); });
    stCard();
  }
  const unit = svg => Math.max(VB[2] / svg.clientWidth, VB[3] / svg.clientHeight);
  function centre(x, y) { const cx = VB[0] + VB[2] / 2, cy = VB[1] + VB[3] / 2; S.x = cx - x * S.z; S.y = cy - y * S.z; }
  function zoomAt(f, px, py) { const svg = $('.dm-svg'), r = svg.getBoundingClientRect(), k = unit(svg), x = VB[0] + VB[2] / 2 + (px - r.left - r.width / 2) * k, y = VB[1] + VB[3] / 2 + (py - r.top - r.height / 2) * k, z = Math.min(9, Math.max(0.9, S.z * f)); S.x = x - (x - S.x) * z / S.z; S.y = y - (y - S.y) * z / S.z; S.z = z; }
  function zoomRail(f) { const r = $('.dm-svg').getBoundingClientRect(); zoomAt(f, r.left + r.width / 2, r.top + r.height / 2); placeRail(); }
  function placeRail() { const v = $('.dm-svg .v'); if (!v) return; const w = VB[2] * S.z, h = VB[3] * S.z, cx = VB[0] + VB[2] / 2, cy = VB[1] + VB[3] / 2; S.x = Math.min(cx - VB[0] * S.z, Math.max(cx - VB[0] * S.z - w, S.x)); S.y = Math.min(cy - VB[1] * S.z, Math.max(cy - VB[1] * S.z - h, S.y)); v.setAttribute('transform', `translate(${S.x} ${S.y}) scale(${S.z})`); }
  function pickStation(id, zoom) { S.st = id; if (zoom) { const p = layout().pos.get(id); S.z = Math.max(S.z, 2.8); if (p) centre(p.x, p.y); placeRail(); } stCard(); }
  const HOURS = { NS: ['5:28 am', '11:52 pm'], EW: ['5:28 am', '11:50 pm'], NE: ['5:42 am', '11:55 pm'], CC: ['5:37 am', '11:45 pm'], DT: ['5:32 am', '11:48 pm'], TE: ['5:40 am', '11:45 pm'] };
  function stCard() {
    const box = $('.dm-map'); box?.querySelector('.dm-stcard')?.remove(); const s = ST.find(x => x.id === S.st); if (!s || S.tab !== 'rail') return;
    const near = NET ? NET.around(s.lat, s.lng, 400).filter(([n]) => NET.nodes[n].kind === 'stop').slice(0, 3) : [], h = sgHour(), peak = (h > 7 && h < 9.5) || (h > 17.5 && h < 20), seen = new Set();
    box.insertAdjacentHTML('beforeend', `<section class="dm-card dm-stcard" aria-label="${esc(s.name)}"><div class="dm-title"><div><b>${esc(s.name)}</b><span class="dm-codes">${badges(s)}</span></div><button type="button" class="dm-ib" data-dm="stclose" aria-label="Close">${ic('x')}</button></div>
      <div class="dm-acts"><button type="button" class="dm-chip" data-dm="sthere" data-v="from">Start here</button><button type="button" class="dm-chip main" data-dm="sthere" data-v="to">Go here</button></div>
      ${s.codes.map(c => c.replace(/\d.*/, '')).filter(k => !seen.has(k) && seen.add(k)).map(k => `<p class="dm-note" style="padding:0"><b style="color:var(--ink)">${LINES[k].name}</b><br>About every ${peak ? LINES[k].peak : LINES[k].off} min${HOURS[k] ? ` · first about ${HOURS[k][0]}, last about ${HOURS[k][1]} on weekdays` : ''}</p>`).join('')}
      ${near.length ? near.map(([n, m]) => stopRow(NET.nodes[n], m).replace('data-dm="stop"', 'data-dm="ststop"')).join('') : ''}</section>`);
  }
  async function savePng() {
    const b = $('[data-dm=png]'), classic = style() === 'classic', W = classic ? 2800 : VB[2] * 2, H = classic ? 1800 : VB[3] * 2, was = b.innerHTML; b.disabled = true; b.textContent = 'Making image…';
    try {
      const svg = classic ? window.mrtClassicSVG() : railSVG(railDark()).replace('<svg ', `<svg width="${W}" height="${H}" `), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), img = new Image();
      img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) throw new Error('image');
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `singapore-mrt-map-${classic ? 'classic' : S.theme}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      b.innerHTML = was;
    } catch { b.textContent = 'Could not make the image'; setTimeout(() => { if (b.isConnected) b.innerHTML = was; }, 2500); }
    b.disabled = false;
  }
})();
