const LABS=[['P1a','Python, NumPy and Pandas'],['P1b','Matplotlib and Seaborn'],['P3','Statistics'],['P4','Cleaning and preprocessing'],['P5','EDA and preprocessing (HDB, California)'],['P6','Linear regression'],['P7','Logistic regression and metrics'],['P7x','Wine quality (extra)'],['RL','Reinforcement learning (tutorial)'],['C1','Concepts: types, stats, cleaning, prep'],['C2','Concepts: regression and classification']];

/* t:'m' multiple choice (o options, a = right index); t:'s' written (a model answer, k key points). c = code shown. */
const B=[
// ---------- P1a ----------
{id:'1a01',l:'P1a',t:'m',q:`What list does the last line return?`,c:`times2_fun = lambda x: x*2
ns = [1, 2, 3, 4]
list(map(lambda x: x*2, ns))`,o:[`[2, 4, 6, 8]`,`[1, 2, 3, 4, 1, 2, 3, 4]`,`20`,`A map object`],a:0,e:`map() runs the lambda on every item: 1→2, 2→4, 3→6, 4→8.
list() turns the map object into a list.`},
{id:'1a02',l:'P1a',t:'m',q:`What does this print?`,c:`ns = [1, 2, 3, 4]
list(filter(lambda x: x < 4, ns))`,o:[`[4]`,`[1, 2, 3]`,`[True, True, True, False]`,`3`],a:1,e:`filter() keeps only the items where the lambda is True.
1, 2 and 3 are less than 4, so you get [1, 2, 3].`},
{id:'1a03',l:'P1a',t:'m',q:`This is the lab's sum-of-squares exercise. What is the result?`,c:`from functools import reduce
ns = [1, 2, 3, 4]
reduce(lambda x, y: x + y, list(map(lambda x: x*x, ns)))`,o:[`10`,`30`,`24`,`[1, 4, 9, 16]`],a:1,e:`map squares each number: 1, 4, 9, 16.
reduce adds them all up: 1+4+9+16 = 30.`},
{id:'1a04',l:'P1a',t:'m',q:`Since Python 3, what does map() return?`,c:`ns = [1, 2, 3, 4]
times2_fun = lambda x: x*2
map(times2_fun, ns)
list(map(times2_fun, ns))   # [2, 4, 6, 8]`,o:[`A list`,`An iterator (map object), so you wrap it in list() to see it`,`A tuple`,`A NumPy array`],a:1,e:`Since Python 3, map() is lazy and returns an iterator.
That is why the lab always writes list(map(...)).`},
{id:'1a05',l:'P1a',t:'m',q:`What does this give?`,c:`names = ["John", "Jane", "Jason"]
list(enumerate(names))`,o:[`[(0, 'John'), (1, 'Jane'), (2, 'Jason')]`,`[(1, 'John'), (2, 'Jane'), (3, 'Jason')]`,`['John', 'Jane', 'Jason']`,`[0, 1, 2]`],a:0,e:`enumerate pairs a counter with each value, and the counter starts at 0 by default.`},
{id:'1a06',l:'P1a',t:'m',q:`What does zip(names, role) give when you wrap it in list()?`,c:`names = ["John", "Jane", "Jason"]
role = ['ML Engineer', 'Web Developer', 'Data Engineer']
list(zip(names, role))`,o:[`One long list of 6 strings`,`Tuples that pair matching items: ('John', 'ML Engineer'), ...`,`A dictionary`,`An error`],a:1,e:`zip takes two lists and pairs the 1st with the 1st, the 2nd with the 2nd, and so on.
Printing zip() on its own shows only <zip object ...>, so the lab uses list().`},
{id:'1a07',l:'P1a',t:'m',q:`What does the last line print?`,c:`import numpy as np
np.random.seed(0)
a3 = np.random.randint(10, size=(3, 4, 5))
print("a3 size: ", a3.size)`,o:[`3`,`12`,`60`,`(3, 4, 5)`],a:2,e:`size is the total number of items: 3 × 4 × 5 = 60.
ndim = 3 (dimensions). shape = (3, 4, 5).`},
{id:'1a08',l:'P1a',t:'m',q:`Why does the lab call np.random.seed(0) first?`,c:`np.random.seed(0)  # seed for reproducibility
a1 = np.random.randint(10, size=6)
print(a1)   # [5 0 3 3 7 9]`,o:[`To make the random numbers the same every run (reproducible)`,`To make the numbers start at 0`,`To speed NumPy up`,`To remove repeated numbers`],a:0,e:`The seed makes "random" numbers predictable, so you get the same arrays each time you run it.`},
{id:'1a09',l:'P1a',t:'m',q:`What is a2[2, -1]?`,c:`a2 = np.array([[12, 5, 2, 4],
               [ 7, 6, 8, 8],
               [ 1, 6, 7, 7]])`,o:[`4`,`1`,`7`,`8`],a:2,e:`Row 2 is the third row: [1, 6, 7, 7].
-1 means the last column, so the answer is 7.`},
{id:'1a10',l:'P1a',t:'m',q:`What does a2[:3, ::2] give?`,c:`a2 = np.array([[12, 5, 2, 4],
               [ 7, 6, 8, 8],
               [ 1, 6, 7, 7]])`,o:[`[[12, 2], [7, 8], [1, 7]]`,`[[12, 5], [7, 6], [1, 6]]`,`[[12, 5, 2], [7, 6, 8]]`,`[[5, 4], [6, 8], [6, 7]]`],a:0,e:`:3 takes all 3 rows. ::2 takes every other column, starting from column 0, so columns 0 and 2.
Row by row: [12, 2], [7, 8], [1, 7].`},
{id:'1a11',l:'P1a',t:'m',q:`Which code gives the FIRST COLUMN [12 7 1] of a2?`,c:`a2 = np.array([[12, 5, 2, 4],
               [ 7, 6, 8, 8],
               [ 1, 6, 7, 7]])`,o:[`a2[0, :]`,`a2[:, 0]`,`a2[0]`,`a2[:1]`],a:1,e:`[rows, columns]. The : means all rows, and 0 means column 0.
a2[0, :] would give the first ROW: [12 5 2 4].`},
{id:'1a12',l:'P1a',t:'m',q:`What does this give?`,c:`arr = np.array(([1,2,3],[4,5,6],[7,8,9]))
arr[arr < 6]`,o:[`[[1,2,3],[4,5]]`,`[1 2 3 4 5]`,`[True True True True True False False False False]`,`[6 7 8 9]`],a:1,e:`A condition inside the brackets keeps only the values where it is True.
The result is a flat 1-D array: [1 2 3 4 5].`},
{id:'1a13',l:'P1a',t:'m',q:`Which reshape will FAIL?`,o:[`np.arange(1, 10).reshape((3, 3))`,`np.arange(1, 10).reshape((9, 1))`,`np.arange(1, 10).reshape((2, 5))`,`np.arange(1, 10).reshape((1, 9))`],a:2,e:`arange(1, 10) holds 9 numbers. The new shape must hold the same number of items.
2 × 5 = 10, not 9, so it errors.`},
{id:'1a14',l:'P1a',t:'m',q:`Why use a NumPy array instead of a Python list (from the lab)?`,o:[`Arrays can hold mixed types`,`Less memory, faster, and maths on the whole array at once (a + 1)`,`Lists cannot be indexed`,`Arrays are sorted automatically`],a:1,e:`The lab says NumPy arrays use less memory, run faster and have built-in maths.
np.array([1,2,3,4]) + 1 works. [1,2,3,4] + 1 gives an error.`},
{id:'1a15',l:'P1a',t:'m',q:`What do the last two lines return?`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2

class_grades['student']
class_grades[['student']]`,o:[`Both return a DataFrame`,`Single brackets give a Series; double brackets give a DataFrame`,`Single brackets give a DataFrame; double brackets give a Series`,`Both return a list`],a:1,e:`One bracket = one column as a Series.
Two brackets = a list of columns, so you get a DataFrame (a table).`},
{id:'1a16',l:'P1a',t:'m',q:`How many rows does the last line return?`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2

class_grades['JN':'AH']`,o:[`2 (JN, RS)`,`3 (JN, RS, AH)`,`1`,`An error`],a:1,e:`Slicing by LABEL includes the end label, so you get JN, RS and AH.
Slicing by number, class_grades[1:3], leaves out the end and gives rows 1 and 2 only.`},
{id:'1a17',l:'P1a',t:'m',q:`Which of these is label-based?`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2

class_grades.loc['JN']
class_grades.iloc[[1,3]]`,o:[`iloc`,`loc`,`Both`,`Neither`],a:1,e:`loc uses labels (names) like class_grades.loc['JN'].
iloc uses integer positions like class_grades.iloc[[1, 3]].`},
{id:'1a18',l:'P1a',t:'m',q:`What does the last line show?`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2

class_grades.iloc[[4],[0,1,3]]`,o:[`Row 4: student, age and grade`,`Rows 0, 1, 3 of column 4`,`Row 4: student, age and town`,`An error`],a:0,e:`iloc[rows, columns]. Row position 4 (Bala) and column positions 0, 1, 3 = student, age, grade.`},
{id:'1a19',l:'P1a',t:'m',q:`How many rows does the last line return?`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2

class_grades[(class_grades["age"]>18) & (class_grades["grade"]<20)]`,o:[`2`,`3`,`5`,`0`],a:1,e:`Ages above 18: 21, 19 and 20 (Rosie, Ah Hock, Bala). Every grade is below 20.
So 3 rows. Use & with brackets around each condition.`},
{id:'1a20',l:'P1a',t:'m',q:`P1 exercise: the scores DataFrame below has 4 columns (student_id, test_1, test_2, test_3). What does the last line do?`,c:`print(scores.head(3))
#   student_id test_1 test_2 test_3
# 0         a0     30     70     50
# 1         a1     60     70     65
# 2         a2     40     60     60

scores["max"] = scores.iloc[:, 1:].max(axis=1)`,o:[`The highest score in each column`,`The highest of test_1 to test_3 for each student (each row)`,`The highest student_id`,`Sorts the scores`],a:1,e:`iloc[:, 1:] skips column 0 (student_id) and keeps the 3 tests.
axis=1 works across each row, so you get each student's best score.`},
{id:'1a21',l:'P1a',t:'m',q:`What does axis=1 mean in the last line?`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2

df = class_grades.iloc[:,[1,3]]   # age, grade
df["average"] = df.mean(axis=1)`,o:[`Average down each column`,`Average across each row`,`Average of the whole table`,`Average of the first column`],a:1,e:`axis=1 goes across the columns, giving one average per row.
axis=0 (the default) goes down each column.`},
{id:'1a22',l:'P1a',t:'m',q:`What do the "na" and "-" values in the price column mean?`,c:`resalePrices = pd.read_csv('HDB media resale prices.csv')
resalePrices.head(6)
#    quarter        town  flat_type   price
# 0  2007-Q2  Ang Mo Kio     1-room      na
# 1  2007-Q2  Ang Mo Kio     2-room       -
# 2  2007-Q2  Ang Mo Kio     3-room  172000
# 3  2007-Q2  Ang Mo Kio     4-room  260000
# 4  2007-Q2  Ang Mo Kio     5-room  372000
# 5  2007-Q2  Ang Mo Kio  Executive       -`,o:[`price is numeric and fine`,`price is read as text (object/str), so it must be cleaned before converting`,`The file is broken`,`pandas will turn them into 0`],a:1,e:`One text value makes the whole column text.
The lab says this means price is non-numeric and needs cleaning first (done in P5).`},
{id:'1a23',l:'P1a',t:'m',q:`A pandas DataFrame column is a…`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2

class_grades['student']   # one column
# Name: student, dtype: str`,o:[`list that can mix types`,`pandas Series that holds one data type`,`NumPy 2-D array`,`dictionary`],a:1,e:`Each column is a Series with one data type. That is how a DataFrame can mix types across columns, unlike a 2-D NumPy array.`},
{id:'1a24',l:'P1a',t:'s',q:`Write code that builds the scores DataFrame (student_id, test_1, test_2, test_3) from a dict and adds a column "max" holding each student's highest test score.`,c:`dict = {"student_id": ["a0","a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9"],
  "test_1": [30, 60, 40, 70, 10, 75, 50, 60, 70, 20],
  "test_2": [70, 70, 60, 80, 20, 60, 65, 100, 55, 75],
  "test_3": [50, 65, 60, 85, 10, 80, 90, 95, 60, 70] }
# keep student_id as a column, not the index`,a:`scores = pd.DataFrame(dict)
scores["max"] = scores.iloc[:, 1:].max(axis=1)`,k:[`pd.DataFrame(dict)`,`iloc[:, 1:] to skip student_id`,`.max(axis=1) works across each row`]},

{id:'1aM1',l:'P1a',t:'m',q:`Which of these are pandas DataFrame methods (from L1)?`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2

class_grades.describe()   # stats
class_grades.head()       # first rows`,o:[`df.describe()`,`df.dropna()`,`df.fit()`,`df.predict()`],a:[0,1],e:`describe() and dropna() are DataFrame methods (L1 slide 14).
fit() and predict() belong to sklearn models, not DataFrames.
Example: df.dropna()  # drops rows with missing values`},
{id:'1aM2',l:'P1a',t:'m',q:`Which of these are DataFrame attributes (used without brackets)?`,c:`print(class_grades)
#     student  age        town  grade
# JN     John   18  Ang Mo Kio    2.4
# RS    Rosie   21      Yishun    3.4
# AH  Ah Hock   19   Toa Payoh    2.7
# ST     Siti   18    Clementi    3.7
# BL     Bala   20    Tampines    3.2`,o:[`df.shape`,`df.dtypes`,`df.head`,`df.describe`],a:[0,1],e:`Attributes just give you a value: df.shape → (rows, columns), df.dtypes → each column's type (L1 slide 13).
head and describe are methods, so you call them with brackets: df.head().`},
// ---------- P1b ----------
{id:'1b01',l:'P1b',t:'m',q:`Which line is the object-oriented (OO) style?`,c:`x = np.linspace(0, 2, 100)  # Sample data.`,o:[`plt.plot(x, x)`,`fig, ax = plt.subplots(figsize=(5, 2.7))`,`plt.xlabel('x label')`,`plt.title("Simple Plot")`],a:1,e:`OO style makes the Figure and Axes yourself, then calls methods on ax (ax.plot, ax.set_xlabel).
pyplot (scripting) style just calls plt.* functions.`},
{id:'1b02',l:'P1b',t:'m',q:`In OO style, how do you set the x-axis label?`,c:`x = np.linspace(0, 2, 100)
fig, ax = plt.subplots(figsize=(5, 2.7))
ax.plot(x, x, label='linear')
# now add an x-axis label…`,o:[`plt.xlabel('x')`,`ax.set_xlabel('x')`,`ax.xlabel('x')`,`fig.xlabel('x')`],a:1,e:`On an Axes object the methods start with set_: set_xlabel, set_ylabel, set_title.`},
{id:'1b03',l:'P1b',t:'m',q:`What does this line do?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

data['species'] = (data
                 .species
                 .apply(lambda x:x.replace('Iris-','')))`,o:[`Deletes the species column`,`Removes the "Iris-" prefix, so "Iris-setosa" becomes "setosa"`,`Counts the species`,`Adds "Iris-" in front`],a:1,e:`.apply runs the lambda on every value, and .replace swaps "Iris-" for nothing.`},
{id:'1b04',l:'P1b',t:'m',q:`What does the last line print?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

data['species'] = data.species.apply(lambda x:x.replace('Iris-',''))
print(data["species"].value_counts())`,o:[`setosa 50, versicolor 50, virginica 50`,`150`,`3`,`The average of each species`],a:0,e:`value_counts counts each category. Iris is balanced, with 50 of each.`},
{id:'1b05',l:'P1b',t:'m',q:`What plot does the last line draw?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

plt.plot(data.sepal_length,
         data.sepal_width,
         ls ='', marker='o')`,o:[`A line plot`,`A scatter plot (dots only, no line)`,`A histogram`,`A boxplot`],a:1,e:`ls='' turns the line off and marker='o' draws dots, so you get a scatter plot.`},
{id:'1b06',l:'P1b',t:'m',q:`What does the last line show?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

g = sns.countplot(x='species', data=data)`,o:[`The mean of each species`,`How many rows there are of each species, as bars`,`A scatter of every pair`,`Correlations`],a:1,e:`countplot draws one bar per category, with the bar's height = the count.`},
{id:'1b07',l:'P1b',t:'m',q:`What does the last line draw?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

sns.pairplot(data, hue='species', size=3)`,o:[`One histogram`,`A scatter plot for every pair of numeric columns, coloured by species`,`A heatmap`,`A boxplot per species`],a:1,e:`pairplot makes a grid of scatter plots of every numeric column against every other. hue colours the dots by species.`},
{id:'1b08',l:'P1b',t:'m',q:`What does the last line show?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

sns.jointplot(x='sepal_length',
              y='sepal_width',
              data=data, size=4)`,o:[`A scatter plot with a histogram of each variable on the edges`,`Only a histogram`,`A pie chart`,`A line chart`],a:0,e:`jointplot = scatter in the middle, with each variable's distribution along the top and side.`},
{id:'1b09',l:'P1b',t:'m',q:`Why does the lab drop "species" before data2.corr()?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

data2 = data.drop("species", axis=1)
correlation = data2.corr()`,o:[`species has missing values`,`species is text, and correlation needs numbers`,`To make it faster`,`species is the target`],a:1,e:`corr() works only on numeric columns, and species is text.
axis=1 means drop a column.`},
{id:'1b10',l:'P1b',t:'m',q:`From this output, which pair has the strongest correlation?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

data2 = data.drop("species", axis=1)
correlation = data2.corr()
# sepal_length vs sepal_width  -0.109369
# sepal_length vs petal_length  0.871754
# sepal_width  vs petal_length -0.420516
# petal_length vs petal_width   0.962757
# sepal_area   vs petal_width   0.375365`,o:[`sepal_length and sepal_width (-0.11)`,`petal_length and petal_width (0.96)`,`sepal_width and petal_length (-0.42)`,`sepal_area and petal_width (0.38)`],a:1,e:`0.96 is closest to 1, so petal_length and petal_width move together almost perfectly.`},
{id:'1b11',l:'P1b',t:'m',q:`What does annot=True do in the last line?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

data2 = data.drop("species", axis=1)
correlation = data2.corr()
sns.heatmap(correlation, annot=True)`,o:[`Adds a title`,`Writes the number in each cell`,`Sorts the columns`,`Changes the colours`],a:1,e:`annot = annotate, which prints each correlation value inside its square.`},
{id:'1b12',l:'P1b',t:'m',q:`Axes vs Axis in Matplotlib:`,o:[`Same thing`,`Axes = one plot area inside the Figure; Axis = the scale, ticks and tick labels`,`Axis = the whole figure`,`Axes = only the x-axis`],a:1,e:`A Figure holds one or more Axes (plots). Each Axes usually has two Axis objects (x and y) that set the scale and ticks.`},
{id:'1b13',l:'P1b',t:'m',q:`According to the lab, what is an Artist?`,o:[`Only the title`,`Everything visible on the Figure, even the Figure, Axes and Axis`,`A seaborn colour palette`,`The person who made the plot`],a:1,e:`Everything you can see on the figure is an Artist: text, lines, Axes and so on.`},
{id:'1b14',l:'P1b',t:'m',q:`Which code makes a new column "sepal_area" (sepal length × sepal width)?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa`,o:[`data['sepal_area'] = data.sepal_length * data.sepal_width`,`data.sepal_area()`,`data.add('sepal_area')`,`data['sepal_length' * 'sepal_width']`],a:0,e:`Assigning to a new column name creates it. Multiplying two Series multiplies row by row.`},
{id:'1b15',l:'P1b',t:'m',q:`What does the last line give?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa

data.groupby('species').mean()`,o:[`One mean for the whole table`,`The mean of every numeric column, for each species`,`The species counts`,`The median per species`],a:1,e:`groupby splits the rows by species, then .mean() averages each column within each group.`},
{id:'1b16',l:'P1b',t:'s',q:`Write seaborn code to draw boxplots of sepal_width for each species, with a title "Boxplot".`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa`,a:`sns.boxplot(x='species', y='sepal_width', data=data)
plt.title("Boxplot")
plt.show()`,k:[`sns.boxplot`,`x='species', y='sepal_width'`,`data=data`,`plt.title`]},

{id:'1bM1',l:'P1b',t:'m',q:`You want to see the shape and spread of ONE numeric column. Which plots fit?`,o:[`Histogram`,`Boxplot`,`Correlation heatmap`,`Countplot`],a:[0,1],e:`Histogram = shape of one column. Boxplot = median, spread and outliers of one column.
A heatmap shows correlations between many columns; a countplot counts categories.
Example: plt.hist(df['price'], bins=8)`},
{id:'1bM2',l:'P1b',t:'m',q:`Which of these are Seaborn functions used in P1?`,c:`data = pd.read_csv(filepath)   # Iris data, 150 rows
print(data.head(2))
#  sepal_length sepal_width petal_length
# 0         5.1         3.5          1.4
# 1         4.9         3.0          1.4
#  petal_width      species
# 0         0.2  Iris-setosa
# 1         0.2  Iris-setosa`,o:[`sns.boxplot()`,`sns.catplot()`,`plt.subplots()`,`np.histogram()`],a:[0,1],e:`boxplot and catplot (countplots / bar graphs) come from Seaborn (sns).
plt.subplots() is Matplotlib; np.histogram() is NumPy.
Example: sns.boxplot(x='town', y='price', data=df)`},
// ---------- P3 ----------
{id:'3-01',l:'P3',t:'m',q:`What is the median of {872, 432, 397, 427, 388, 782, 397}?`,o:[`397`,`427`,`432`,`527.9`],a:1,e:`Sort it: 388, 397, 397, 427, 432, 782, 872. With 7 values, the middle (4th) one is 427.`},
{id:'3-02',l:'P3',t:'m',q:`What is the mode of {872, 432, 432, 432, 388, 782, 388}?`,o:[`388`,`432`,`782`,`No mode`],a:1,e:`The mode is the most frequent value. 432 appears 3 times.`},
{id:'3-03',l:'P3',t:'m',q:`What skew is Revenue?`,c:`df = pd.read_csv('fortune500.csv')   # (25500, 5)
# columns: Year, Rank, Company,
#   Revenue (in millions), Profit (in millions)

df['Revenue (in millions)'].mean()
# 4273.329635294118
df['Revenue (in millions)'].median()
# 1019.0`,o:[`Negative (left)`,`Positive (right)`,`No skew`,`Cannot tell`],a:1,e:`Mean > median > mode means a long right tail, so it is positively skewed.
Big companies pull the mean up.`},
{id:'3-04',l:'P3',t:'m',q:`The lab ran this. What does it conclude?`,c:`df = pd.read_csv('fortune500.csv')   # (25500, 5)
# columns: Year, Rank, Company,
#   Revenue (in millions), Profit (in millions)

df['Revenue (in millions)'].skew()
# 9.32673729580641`,o:[`Roughly symmetric`,`Moderately skewed`,`Highly skewed right (greater than 1)`,`Highly skewed left`],a:2,e:`Skew above 1 = highly skewed. Positive = tail to the right.`},
{id:'3-05',l:'P3',t:'m',q:`What kind of curve is Revenue?`,c:`df = pd.read_csv('fortune500.csv')   # (25500, 5)
# columns: Year, Rank, Company,
#   Revenue (in millions), Profit (in millions)

df['Revenue (in millions)'].kurt()
# 132.04561027793167`,o:[`Platykurtic: flat peak, thin tails`,`Leptokurtic: higher, sharper peak with longer, fatter tails`,`Mesokurtic: normal`,`Uniform`],a:1,e:`Kurtosis > 3 (excess > 0) = leptokurtic. Compared with a normal curve, the peak is higher and sharper and the tails are fatter.`},
{id:'3-06',l:'P3',t:'m',q:`df.describe() leaves out Company and Profit. Why?`,c:`df = pd.read_csv('fortune500.csv')   # (25500, 5)
# columns: Year, Rank, Company,
#   Revenue (in millions), Profit (in millions)

df.info()
# Year                   int64
# Rank                   int64
# Company                object
# Revenue (in millions)  float64
# Profit (in millions)   object
df.describe()   # shows Year, Rank, Revenue`,o:[`They have missing values`,`describe() shows numeric columns only, and those are object (text) columns`,`They are the index`,`It is a bug`],a:1,e:`By default describe() summarises numeric columns only.
Profit was read as object because it contains non-numeric values.`},
{id:'3-07',l:'P3',t:'m',q:`What is the lesson from this output?`,c:`salaries = [22000, 21000, 26000, 31000, 19000, 21500, 800000, 24500, 25000, 24000]
salaries_woPerson7 = [22000, 21000, 26000, 31000, 19000, 21500, 24500, 25000, 24000]
print(np.std(salaries))             # 232887.72
print(np.std(salaries_woPerson7))   # 3300.77
# 800000 = Michael Jordan (Person 7)`,o:[`SD is not affected by outliers`,`A very high SD can mean there are outliers`,`The mean is a better measure`,`SD should always be about 3,000`],a:1,e:`One extreme value blows up the SD. The lab says a low SD means few or no outliers, and a high SD means there may be significant outliers.`},
{id:'3-08',l:'P3',t:'m',q:`Why ddof=0 in solution 2?`,c:`#solution 1
sd = np.std(salaries)
#solution 2
df_salaries = pd.DataFrame([22000, 21000, 26000, 31000, 19000, 21500, 800000, 24500, 25000, 24000])
print(df_salaries.std(ddof=0))`,o:[`To round the answer`,`So pandas uses the population formula (divide by n), matching np.std`,`To drop missing values`,`To speed it up`],a:1,e:`np.std uses ddof=0 (divide by n) by default. pandas .std() uses ddof=1 (divide by n−1).
ddof=0 makes the two match.`},
{id:'3-09',l:'P3',t:'m',q:`Mean 5.92, median 6, mode 7. What skew is it?`,c:`score = {"score":[1,2,3,4,5,6,7,8,9,10],
  "No of students":[2,3,8,7,13,18,23,12,5,1]}
# 2 students scored 1, 3 scored 2, ...
# mean 5.923913043478261
# mode 7
# median 6.0`,o:[`Positive (right)`,`Negative (left)`,`None`,`Leptokurtic`],a:1,e:`Mode > Median > Mean means negatively (left) skewed. The lab got skew() = -0.51.`},
{id:'3-10',l:'P3',t:'m',q:`Which is correct?`,c:`df = pd.read_csv("wage.csv")   # 3000 rows
# columns include: year, age, maritl, race,
#   education, region, jobclass, health,
#   health_ins, logwage, wage
# education values: '1. < HS Grad', '2. HS Grad',
#   '3. Some College', '4. College Grad',
#   '5. Advanced Degree'

print("mean=", df["wage"].mean())
print("median=", df["wage"].median())
print("skew=", df["wage"].skew())
print("kurtosis=", df["wage"].kurt())
# mean= 111.70360820174345
# median= 104.921506533664
# skew= 1.6823301828226196
# kurtosis= 4.83901209250617`,o:[`Left-skewed and platykurtic`,`Right-skewed and leptokurtic`,`Symmetric and normal`,`Right-skewed and platykurtic`],a:1,e:`Positive skew (mean > median) = right-skewed. Kurtosis above 3 = leptokurtic.`},
{id:'3-11',l:'P3',t:'m',q:`What does the last line give?`,c:`df = pd.read_csv("wage.csv")   # 3000 rows
# columns include: year, age, maritl, race,
#   education, region, jobclass, health,
#   health_ins, logwage, wage
# education values: '1. < HS Grad', '2. HS Grad',
#   '3. Some College', '4. College Grad',
#   '5. Advanced Degree'

df['wage'].groupby(df['education']).describe()`,o:[`One summary for all wages`,`count, mean, std, min, quartiles and max of wage for each education level`,`The number of education levels`,`A plot`],a:1,e:`Group wage by education, then describe() each group, giving one row of stats per education level.`},
{id:'3-12',l:'P3',t:'m',q:`The original data has skew 0.77. Which transform worked best?`,c:`np.random.seed(0)
data = np.random.beta(a=4, b=15, size=300)
print(pd.DataFrame(data).skew())   # 0.766207

data_log = np.log(data)          # skew -0.554959
data_sq  = np.sqrt(data)         # skew  0.134706
data_rec = np.reciprocal(data)   # skew  2.736654`,o:[`Log`,`Square root`,`Reciprocal`,`None of them`],a:1,e:`The best one brings skew closest to 0. Square root gives 0.13.
Reciprocal made it much worse (2.74).`},
{id:'3-13',l:'P3',t:'m',q:`How does the lab check whether a transform helped?`,c:`df = pd.DataFrame(data)
df1 = pd.DataFrame(data_log)
print(df.skew())
print(df1.skew())`,o:[`Compare the mean before and after`,`Compare .skew() before and after (closer to 0 is better)`,`Count the rows`,`Look at the max`],a:1,e:`print(df.skew()) and print(df1.skew()), then see which is closer to 0.`},
{id:'3-14',l:'P3',t:'m',q:`Which features have |correlation| > 0.5 with MEDV?`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)

cor = df.corr()
cor_target = abs(cor["MEDV"])
print(cor_target)
# CRIM     0.388305    TAX      0.468536
# ZN       0.360445    PTRATIO  0.507787
# INDUS    0.483725    B        0.333461
# CHAS     0.175260    LSTAT    0.737663
# NOX      0.427321    MEDV     1.000000
# RM       0.695360
# AGE      0.376955
# DIS      0.249929
# RAD      0.381626`,o:[`CRIM, ZN, INDUS`,`RM, PTRATIO, LSTAT`,`NOX, AGE, DIS`,`TAX, RAD, B`],a:1,e:`cor_target[cor_target > 0.5] keeps RM (0.70), PTRATIO (0.51) and LSTAT (0.74), plus MEDV itself.`},
{id:'3-15',l:'P3',t:'m',q:`Why does the lab use abs(cor["MEDV"])?`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)

cor = df.corr()
cor_target = abs(cor["MEDV"])
relevant_features = cor_target[cor_target>0.5]`,o:[`To remove missing values`,`So strong NEGATIVE correlations count as strong too`,`To round the numbers`,`abs sorts the values`],a:1,e:`-0.74 is just as strong as +0.74. abs() drops the sign so you can filter by strength.`},
{id:'3-16',l:'P3',t:'m',q:`RM and LSTAT are both kept so far, but they correlate with each other. Which one does the lab keep, and why?`,c:`# correlation with MEDV (abs):
# RM 0.695360   PTRATIO 0.507787
# LSTAT 0.737663
print(df[["RM","LSTAT"]].corr())
#              RM     LSTAT
# RM     1.000000 -0.613808
# LSTAT -0.613808  1.000000`,o:[`RM, because it is positive`,`LSTAT, because its correlation with MEDV is higher (0.74 vs 0.70)`,`Both`,`Neither`],a:1,e:`Linear regression assumes the inputs are not correlated with each other. Keep the one more related to the target: LSTAT.
That leaves LSTAT and PTRATIO.`},
{id:'3-17',l:'P3',t:'m',q:`What is the conclusion?`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)

group1 = df.loc[df["RAD"]==1, 'DIS']
group2 = df.loc[df["RAD"]==2, 'DIS']
t_stat, p_val = stats.ttest_ind(group1, group2)
# T-Statistic: 2.76
# P-Value: 0.0085`,o:[`No difference`,`Reject H0: the mean distance is significantly different`,`The test failed`,`The data is normal`],a:1,e:`p = 0.0085 < 0.05, so reject H0 (no difference). The two groups' mean DIS really differ.`},
{id:'3-18',l:'P3',t:'m',q:`Which function runs a t-test on these two groups?`,c:`from scipy import stats
group1 = df.loc[df["RAD"]==1, 'DIS']
group2 = df.loc[df["RAD"]==2, 'DIS']`,o:[`stats.ttest_ind(group1, group2)`,`stats.chi2(group1, group2)`,`df.ttest()`,`np.ttest(group1, group2)`],a:0,e:`from scipy import stats. ttest_ind compares the means of two independent groups.`},
{id:'3-19',l:'P3',t:'m',q:`Which one is NOT a measure of variability (dispersion) in the lab?`,o:[`Standard deviation`,`IQR`,`Mode`,`Kurtosis`],a:2,e:`The mode is a measure of central tendency, along with the mean and median.
Variance, SD, IQR, min/max, skewness and kurtosis describe spread and shape.`},
{id:'3-20',l:'P3',t:'s',q:`Boston housing: describe the lab's steps to choose features for predicting MEDV, and the final features kept.`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)

cor = df.corr()
cor_target = abs(cor["MEDV"])
print(cor_target)
# CRIM     0.388305    TAX      0.468536
# ZN       0.360445    PTRATIO  0.507787
# INDUS    0.483725    B        0.333461
# CHAS     0.175260    LSTAT    0.737663
# NOX      0.427321    MEDV     1.000000
# RM       0.695360
# AGE      0.376955
# DIS      0.249929
# RAD      0.381626`,a:`1. cor = df.corr() and plot a heatmap.
2. cor_target = abs(cor["MEDV"]); keep features above 0.5: RM, PTRATIO, LSTAT.
3. Check those features against each other. RM and LSTAT correlate at -0.61, so drop one.
4. Keep LSTAT (higher correlation with MEDV). Final: LSTAT and PTRATIO.`,k:[`abs correlation with MEDV > 0.5`,`RM, PTRATIO, LSTAT selected`,`Inputs should not be correlated with each other`,`Drop RM, keep LSTAT and PTRATIO`]},
{id:'3-21',l:'P3',t:'s',q:`Write code to print the mean, median, mode, skewness and kurtosis of df["wage"].`,c:`df = pd.read_csv("wage.csv")   # 3000 rows
# columns include: year, age, maritl, race,
#   education, region, jobclass, health,
#   health_ins, logwage, wage
# education values: '1. < HS Grad', '2. HS Grad',
#   '3. Some College', '4. College Grad',
#   '5. Advanced Degree'`,a:`print(df["wage"].mean())
print(df["wage"].median())
print(df["wage"].mode())
print(df["wage"].skew())
print(df["wage"].kurt())`,k:[`.mean() .median() .mode()`,`.skew()`,`.kurt()`]},

{id:'3M01',l:'P3',t:'m',q:`A column is right (positive) skewed. Which are true?`,o:[`Mean > median`,`It has a long tail to the right`,`Mean < median`,`Mode > Median > Mean`],a:[0,1],e:`Right skew = a few very big values make a long tail on the right, and they pull the mean up, so mean > median (L3).
L3 order rule: Mode < Median < Mean → positive skew.
Example: df['salary'].skew()  # positive number`},
{id:'3M02',l:'P3',t:'m',q:`Which transforms help fix right skew (L3 / P3)?`,o:[`Log`,`Square root`,`Reciprocal (1/x)`,`One-hot encoding`],a:[0,1,2],e:`Log is the strongest common fix, square root is milder, reciprocal is very strong (L3 slide 17).
One-hot encoding is for categories, not skew.
Example: df['price_log'] = np.log(df['price'])`},
// ---------- P4 ----------
{id:'4-01',l:'P4',t:'m',q:`What does keep=False do in the last line?`,c:`data = pd.read_csv("ride_sharing_new.csv")
data.head(2)
#      duration  station_A_name  station_B_name
# 0  12 minutes  Berry St at...  Broadway at...
# 1  24 minutes  Powell St BA..  Eureka Valle..
#   user_type  user_birth_year  user_gender
# 0         2             1959         Male
# 1         2             1965         Male
# (also: station_A_id, station_B_id, bike_id)

duplicates = data.duplicated(subset=["station_A_name","station_B_name","duration"], keep=False)`,o:[`Marks only the first copy`,`Marks ALL copies of a duplicate as True`,`Drops the duplicates`,`Ignores the subset`],a:1,e:`keep=False flags every copy, so you can see all the duplicated rows together (then sort them).`},
{id:'4-02',l:'P4',t:'m',q:`What do the last two lines do with partly duplicated rides?`,c:`data = pd.read_csv("ride_sharing_new.csv")
data.head(2)
#      duration  station_A_name  station_B_name
# 0  12 minutes  Berry St at...  Broadway at...
# 1  24 minutes  Powell St BA..  Eureka Valle..
#   user_type  user_birth_year  user_gender
# 0         2             1959         Male
# 1         2             1965         Male
# (also: station_A_id, station_B_id, bike_id)

data_drop = data.drop_duplicates(keep="first", inplace=False)
statistics = {'user_birth_year': 'min'}
new_data = data_drop.groupby(["station_A_name","station_B_name","duration"]).agg(statistics).reset_index()`,o:[`Deletes all rides`,`Merges rows with the same stations and duration into one, keeping the smallest birth year`,`Counts the rides`,`Sorts by birth year`],a:1,e:`groupby on the matching columns, then .agg with 'min' collapses each group into one row.`},
{id:'4-03',l:'P4',t:'m',q:`user_type holds 1, 2, 3 (free riders, pay per ride, monthly subscribers). What is the right fix?`,c:`data = pd.read_csv("ride_sharing_new.csv")
data.head(2)
#      duration  station_A_name  station_B_name
# 0  12 minutes  Berry St at...  Broadway at...
# 1  24 minutes  Powell St BA..  Eureka Valle..
#   user_type  user_birth_year  user_gender
# 0         2             1959         Male
# 1         2             1965         Male
# (also: station_A_id, station_B_id, bike_id)

data.info()
# duration         object
# user_type        int64
# user_birth_year  int64`,o:[`astype(int)`,`astype("category")`,`astype(float)`,`Leave it`],a:1,e:`The numbers are labels, not amounts, so make them category.
The lab then checks with assert data['user_type'].dtype == 'category'.`},
{id:'4-04',l:'P4',t:'m',q:`duration holds text like "12 minutes". Which code makes it an integer?`,c:`data = pd.read_csv("ride_sharing_new.csv")
data.head(2)
#      duration  station_A_name  station_B_name
# 0  12 minutes  Berry St at...  Broadway at...
# 1  24 minutes  Powell St BA..  Eureka Valle..
#   user_type  user_birth_year  user_gender
# 0         2             1959         Male
# 1         2             1965         Male
# (also: station_A_id, station_B_id, bike_id)`,o:[`data['duration'].astype(int)`,`data['duration'].str.strip("minutes").astype(int)`,`int(data['duration'])`,`data['duration'].str.lower()`],a:1,e:`First remove the word with .str.strip("minutes"), then astype(int).
Converting straight away fails because of the text.`},
{id:'4-05',l:'P4',t:'m',q:`What happens if the assert is True?`,c:`data = pd.read_csv("ride_sharing_new.csv")
data.head(2)
#      duration  station_A_name  station_B_name
# 0  12 minutes  Berry St at...  Broadway at...
# 1  24 minutes  Powell St BA..  Eureka Valle..
#   user_type  user_birth_year  user_gender
# 0         2             1959         Male
# 1         2             1965         Male
# (also: station_A_id, station_B_id, bike_id)

dur = data['duration'].str.strip("minutes")
data["duration"] = dur.astype(int)
assert data['duration'].dtype == 'int'`,o:[`It prints True`,`Nothing happens (silent); it only raises AssertionError if False`,`It converts the column`,`It returns the dtype`],a:1,e:`assert is a check. Silence means you passed, and an AssertionError means you failed.`},
{id:'4-06',l:'P4',t:'m',q:`The earliest allowed birth year is 1953. Which line caps the out-of-range values?`,c:`data = pd.read_csv("ride_sharing_new.csv")
data.head(2)
#      duration  station_A_name  station_B_name
# 0  12 minutes  Berry St at...  Broadway at...
# 1  24 minutes  Powell St BA..  Eureka Valle..
#   user_type  user_birth_year  user_gender
# 0         2             1959         Male
# 1         2             1965         Male
# (also: station_A_id, station_B_id, bike_id)`,o:[`data["user_birth_year"].min(1953)`,`data.loc[data["user_birth_year"] < 1953, "user_birth_year"] = 1953`,`data.drop(1953)`,`data["user_birth_year"] = 1953`],a:1,e:`.loc[condition, column] = value changes only the rows that match.
The last option would set EVERY row to 1953.`},
{id:'4-07',l:'P4',t:'m',q:`How many rows had "Neutral"?`,c:`airlines = pd.read_csv("airlines_final.csv")
print(airlines.shape)   # (2477, 12)
print(airlines['safety'].unique())
# ['Neutral' 'Very safe' 'Somewhat safe'
#  'Very unsafe' 'Somewhat unsafe']

cat_clean = ["Neutral"]
cat_clean_rows = airlines['safety'].isin(cat_clean)
airlines_clean = airlines[~cat_clean_rows]
print(airlines_clean.shape)   # (2174, 12)`,o:[`2174`,`303`,`2477`,`0`],a:1,e:`2477 − 2174 = 303 rows. ~ means NOT, so it keeps the rows that are not Neutral.`},
{id:'4-08',l:'P4',t:'m',q:`What did the lab do to clean dest_region?`,c:`print(airlines['dest_region'].unique())
# ['Asia' 'Canada/Mexico' 'West US'
#  'East US' 'Midwest US' 'EAST US'
#  'Middle East' 'Europe' 'eur'
#  'Central/South America'
#  'Australia/New Zealand' 'middle east']`,o:[`str.upper() only`,`str.lower(), then replace({'eur': 'europe'})`,`dropna()`,`pd.get_dummies`],a:1,e:`Lowercase everything so the capitals match, then map the short form 'eur' to 'europe'.`},
{id:'4-09',l:'P4',t:'m',q:`What is the fix for dest_size?`,c:`print(airlines['dest_size'].unique())
# ['Hub' 'Small' '    Hub' 'Medium'
#  'Large' 'Hub     ' '    Small'
#  'Medium     ' '    Medium'
#  'Small     ' '    Large' 'Large     ']`,o:[`str.strip()`,`str.lower()`,`astype(int)`,`replace('Hub', 'hub')`],a:0,e:`strip() removes spaces at the start and end, leaving 4 clean values: Hub, Small, Medium, Large.`},
{id:'4-10',l:'P4',t:'m',q:`A flight waited exactly 180 minutes. What wait_type does it get?`,c:`label_ranges = [0, 60, 180, np.inf]
label_names = ['short', 'medium', 'long']
airlines['wait_type'] = pd.cut(airlines["wait_min"], bins=label_ranges, labels=label_names)
# the flight's wait_min = 180.0`,o:[`short`,`medium`,`long`,`NaN`],a:1,e:`pd.cut includes the RIGHT edge by default, so the bins are (0, 60], (60, 180] and (180, inf].
180 falls in (60, 180], which is medium.`},
{id:'4-11',l:'P4',t:'m',q:`How does the lab make day_week ('weekday' or 'weekend')?`,c:`print(airlines['day'].unique())
# ['Tuesday' 'Friday' 'Thursday'
#  'Wednesday' 'Monday' 'Sunday' 'Saturday']`,o:[`pd.cut on day`,`A dict mapping each day to weekday or weekend, then airlines['day'].replace(mappings)`,`LabelEncoder`,`str.contains`],a:1,e:`mappings = {'Monday': 'weekday', ..., 'Sunday': 'weekend'}, then .replace(mappings).`},
{id:'4-12',l:'P4',t:'m',q:`Which line drops ONLY the rows with missing inv_amount?`,c:`banking = pd.read_csv("banking_dirty.csv")
print(banking.isna().sum())
# cust_id         0   fund_A            0
# birth_date      0   fund_B            0
# Age             0   fund_C            0
# acct_amount     0   fund_D            0
# inv_amount     10   account_opened    0
#                     last_transaction  0`,o:[`banking.dropna()`,`banking.dropna(subset=['inv_amount'])`,`banking.drop('inv_amount', axis=1)`,`banking.fillna(0)`],a:1,e:`subset limits the check to that column. drop(..., axis=1) would delete the whole column instead.`},
{id:'4-13',l:'P4',t:'m',q:`How does the lab fill the missing inv_amount values?`,c:`banking = pd.read_csv("banking_dirty.csv")
print(banking.isna().sum())
# cust_id         0   fund_A            0
# birth_date      0   fund_B            0
# Age             0   fund_C            0
# acct_amount     0   fund_D            0
# inv_amount     10   account_opened    0
#                     last_transaction  0`,o:[`With 0`,`With the mean: banking.fillna({'inv_amount': inv_imp})`,`With the mode`,`With the next row`],a:1,e:`inv_imp = np.mean(banking["inv_amount"]) (about 47,315), then fillna with a dict {column: value}.`},
{id:'4-14',l:'P4',t:'m',q:`What is this check called, and what does it find?`,c:`banking = pd.read_csv("banking_dirty.csv")
print(banking.isna().sum())
# cust_id         0   fund_A            0
# birth_date      0   fund_B            0
# Age             0   fund_C            0
# acct_amount     0   fund_D            0
# inv_amount     10   account_opened    0
#                     last_transaction  0

fund_columns = ['fund_A', 'fund_B', 'fund_C', 'fund_D']
inv_equ = banking[fund_columns].sum(axis=1) == banking["inv_amount"]
inconsistent_inv = banking[~inv_equ]
print(inconsistent_inv.shape[0])   # 17`,o:[`Duplicate check: repeated rows`,`Cross-field validation: rows where the funds do not add up to inv_amount (17 rows)`,`Range check: values out of range`,`Type check`],a:1,e:`Cross-field validation checks columns against each other. sum(axis=1) adds across each row.
The lab found 17 inconsistent rows.`},
{id:'4-15',l:'P4',t:'m',q:`Type is the first column. Which code makes X (features) and y (output)?`,c:`wine = pd.read_csv("wines.csv")   # 178 rows
# columns: Type, Alcohol, Malic acid, Ash,
#  Alcalinity of ash, Magnesium,
#  Total phenols, Flavanoids,
#  Nonflavanoid phenols, Proanthocyanins,
#  Color intensity, Hue,
#  OD280/OD315 of diluted wines, Proline
# Type (1, 2 or 3) is the first column`,o:[`X = wine.iloc[:, 0]; y = wine.iloc[:, 1:]`,`X = wine.iloc[:, 1:]; y = wine.iloc[:, 0]`,`X = wine; y = wine.Type`,`X = wine.iloc[0]; y = wine.iloc[1:]`],a:1,e:`y = column 0 (Type). X = every column from 1 onwards (13 features).`},
{id:'4-16',l:'P4',t:'m',q:`What are the train and test sizes?`,c:`wine = pd.read_csv("wines.csv")   # 178 rows
# columns: Type, Alcohol, Malic acid, Ash,
#  Alcalinity of ash, Magnesium,
#  Total phenols, Flavanoids,
#  Nonflavanoid phenols, Proanthocyanins,
#  Color intensity, Hue,
#  OD280/OD315 of diluted wines, Proline
# Type (1, 2 or 3) is the first column

X = wine.iloc[:, 1:]
y = wine.iloc[:, 0]
print(X.shape)   # (178, 13)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, stratify=y, random_state=42)
#you can also change the split by specifying test_size`,o:[`142 / 36`,`133 / 45`,`89 / 89`,`160 / 18`],a:1,e:`The default test size is 25%: 178 × 0.25 = 44.5, rounded up to 45 test, leaving 133 train.`},
{id:'4-17',l:'P4',t:'m',q:`How does the lab check that the split is stratified?`,c:`wine = pd.read_csv("wines.csv")   # 178 rows
# columns: Type, Alcohol, Malic acid, Ash,
#  Alcalinity of ash, Magnesium,
#  Total phenols, Flavanoids,
#  Nonflavanoid phenols, Proanthocyanins,
#  Color intensity, Hue,
#  OD280/OD315 of diluted wines, Proline
# Type (1, 2 or 3) is the first column

X = wine.iloc[:, 1:]
y = wine.iloc[:, 0]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, stratify=y, random_state=42)`,o:[`print(X_train.shape)`,`Compare y.value_counts(), y_train.value_counts() and y_test.value_counts()`,`assert len(y_test) == 45`,`Plot a heatmap`],a:1,e:`The class proportions should match. Type 2:1:3 is 71:59:48 overall and 18:15:12 in test.`},
{id:'4-18',l:'P4',t:'m',q:`Which column does the lab log-transform?`,c:`X = wine.iloc[:, 1:]
y = wine.iloc[:, 0]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, stratify=y, random_state=42)
X_train.var()
# Alcohol              0.643048
# Malic acid           1.188691
# Ash                  0.071125
# Alcalinity of ash   11.332573
# Magnesium          224.469697
# Color intensity      5.596352
# Proline          92966.970267
# (others below 1)`,o:[`Magnesium`,`Proline`,`Ash`,`Hue`],a:1,e:`Proline has by far the biggest variance. After np.log its variance is about 0.16.`},
{id:'4-19',l:'P4',t:'m',q:`After the last line, what do Ash, Alcalinity of ash and Magnesium each have?`,c:`X = wine.iloc[:, 1:]
y = wine.iloc[:, 0]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, stratify=y, random_state=42)
scaler = StandardScaler()
wine_subset = X_train[["Ash", "Alcalinity of ash", "Magnesium"]]
wine_subset_scaled = scaler.fit_transform(wine_subset)`,o:[`min 0 and max 1`,`mean 0 and standard deviation 1`,`median 0`,`only positive values`],a:1,e:`StandardScaler = (x − mean) / SD. MinMaxScaler is the one that gives 0 to 1.`},
{id:'4-20',l:'P4',t:'m',q:`Task: drop columns with correlation > 0.59 with two or more columns. Which did the lab drop?`,c:`X = wine.iloc[:, 1:]
y = wine.iloc[:, 0]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, stratify=y, random_state=42)
cor = X_train.corr()
cor_target = cor[cor>0.59]
sns.heatmap(cor_target, annot=True)
# Total phenols is > 0.59 with Flavanoids
#   and OD280/OD315 of diluted wines`,o:[`Proline`,`Total phenols`,`Alcohol`,`Hue`],a:1,e:`From the heatmap, cor[cor > 0.59] shows Total phenols is highly correlated with several others, so X_train.drop("Total phenols", axis=1).`},
{id:'4-21',l:'P4',t:'m',q:`What does the LabelEncoder give for Y and N?`,c:`hiking = pd.read_csv("hiking.csv")
# Accessible: 'Y' or 'N'
# Difficulty: 'Easy', 'Easy ', 'Easy/Moderate',
#   'Moderate', 'Moderate/Difficult', 'Various'

enc = LabelEncoder()
hiking["Accessible_enc"] = enc.fit_transform(hiking["Accessible"])`,o:[`Y = 0, N = 1`,`Y = 1, N = 0`,`Y = 2, N = 1`,`Two new columns`],a:1,e:`LabelEncoder numbers the classes alphabetically: N → 0, Y → 1. Good for binary columns.`},
{id:'4-22',l:'P4',t:'m',q:`The output has BOTH an "Easy" and an "Easy " column. Why?`,c:`hiking = pd.read_csv("hiking.csv")
# Accessible: 'Y' or 'N'
# Difficulty: 'Easy', 'Easy ', 'Easy/Moderate',
#   'Moderate', 'Moderate/Difficult', 'Various'

ohc = pd.get_dummies(hiking["Difficulty"], dtype="int")
print(ohc.head())
#  Easy  Easy   Easy/Moderate  Moderate ...
# 0   0      0              0         0
# 1   1      0              0         0`,o:[`get_dummies always duplicates`,`Some values have a trailing space, so pandas sees two different categories; strip() first`,`Easy is very common`,`dtype="int" causes it`],a:1,e:`"Easy" and "Easy " are different strings. It is the same inconsistent-category problem as dest_size, so clean with .str.strip() before encoding.`},
{id:'4-23',l:'P4',t:'m',q:`Which encoder does the lab use for Difficulty?`,c:`hiking = pd.read_csv("hiking.csv")
# Accessible: 'Y' or 'N'
# Difficulty: 'Easy', 'Easy ', 'Easy/Moderate',
#   'Moderate', 'Moderate/Difficult', 'Various'`,o:[`LabelEncoder`,`One-hot (pd.get_dummies)`,`MinMaxScaler`,`np.log`],a:1,e:`Many categories → one-hot, one 0/1 column per category. LabelEncoder was used for the 2-value Accessible column.`},
{id:'4-24',l:'P4',t:'s',q:`Write code to set every user_birth_year below 1953 to 1953, then check it with assert.`,c:`data = pd.read_csv("ride_sharing_new.csv")
data.head(2)
#      duration  station_A_name  station_B_name
# 0  12 minutes  Berry St at...  Broadway at...
# 1  24 minutes  Powell St BA..  Eureka Valle..
#   user_type  user_birth_year  user_gender
# 0         2             1959         Male
# 1         2             1965         Male
# (also: station_A_id, station_B_id, bike_id)`,a:`data.loc[data["user_birth_year"] < 1953, "user_birth_year"] = 1953
assert data["user_birth_year"].min() > 1952`,k:[`.loc[condition, column] = 1953`,`assert with .min()`]},
{id:'4-25',l:'P4',t:'s',q:`Write code to find the rows where safety is "Neutral" and drop them, then print the shapes before and after.`,c:`airlines = pd.read_csv("airlines_final.csv")
print(airlines.shape)   # (2477, 12)
print(airlines['safety'].unique())
# ['Neutral' 'Very safe' 'Somewhat safe'
#  'Very unsafe' 'Somewhat unsafe']`,a:`cat_clean_rows = airlines['safety'].isin(["Neutral"])
airlines_clean = airlines[~cat_clean_rows]
print(airlines.shape)
print(airlines_clean.shape)`,k:[`.isin(["Neutral"])`,`~ to keep the others`,`.shape before and after`]},
{id:'4-26',l:'P4',t:'s',q:`Explain cross-field validation using the banking example, and write the code.`,c:`banking = pd.read_csv("banking_dirty.csv")
print(banking.isna().sum())
# cust_id         0   fund_A            0
# birth_date      0   fund_B            0
# Age             0   fund_C            0
# acct_amount     0   fund_D            0
# inv_amount     10   account_opened    0
#                     last_transaction  0
# fund_A to fund_D should add up to inv_amount`,a:`Cross-field validation checks that related columns agree. fund_A to fund_D should add up to inv_amount.
inv_equ = banking[fund_columns].sum(axis=1) == banking["inv_amount"]
inconsistent_inv = banking[~inv_equ]   # 17 rows`,k:[`Columns checked against each other`,`sum(axis=1) across the fund columns`,`Compare with inv_amount`,`~ gives the inconsistent rows`]},

{id:'4M01',l:'P4',t:'m',q:`Which are ways to fix out-of-range values like age = 200 (L4 slide 9)?`,c:`data = pd.read_csv("ride_sharing_new.csv")
data.head(2)
#      duration  station_A_name  station_B_name
# 0  12 minutes  Berry St at...  Broadway at...
# 1  24 minutes  Powell St BA..  Eureka Valle..
#   user_type  user_birth_year  user_gender
# 0         2             1959         Male
# 1         2             1965         Male
# (also: station_A_id, station_B_id, bike_id)
# rule: earliest birth year is 1953`,o:[`Remove the data`,`Treat it as missing and impute`,`Set a min and max (cap it)`,`One-hot encode the column`],a:[0,1,2],e:`L4 slide 9: remove it, treat as missing and impute, set min and max, or set a custom value.
Example from P4: data.loc[data['user_birth_year'] < 1953, 'user_birth_year'] = 1953  # cap`},
{id:'4M02',l:'P4',t:'m',q:`'Male', 'MALE' and ' male' should all be one category. Which help?`,c:`print(airlines['dest_size'].unique())
# ['Hub' 'Small' '    Hub' 'Medium' ...]
print(airlines['dest_region'].unique())
# [... 'East US' ... 'EAST US' ...]`,o:[`.str.lower()`,`.str.strip()`,`.astype(int)`,`.drop_duplicates()`],a:[0,1],e:`lower() makes the case the same, strip() removes spaces at the start and end (P4).
astype(int) changes type; drop_duplicates() removes repeated rows, not messy text.
Example: df['gender'].str.strip().str.lower()`},
// ---------- P5 ----------
{id:'5-01',l:'P5',t:'m',q:`What does this do to the price column?`,c:`resalePrices = pd.read_csv('HDB media resale prices.csv')
resalePrices.head(6)
#    quarter        town  flat_type   price
# 0  2007-Q2  Ang Mo Kio     1-room      na
# 1  2007-Q2  Ang Mo Kio     2-room       -
# 2  2007-Q2  Ang Mo Kio     3-room  172000
# 3  2007-Q2  Ang Mo Kio     4-room  260000
# 4  2007-Q2  Ang Mo Kio     5-room  372000
# 5  2007-Q2  Ang Mo Kio  Executive       -

price_mask = (resalePrices.price.str.lower() == "na") | (resalePrices.price.str.lower() == "-")
resalePrices.loc[price_mask, "price"] = pd.NA`,o:[`Deletes those rows`,`Turns every "na" and "-" price into a real missing value (pd.NA)`,`Converts price to int`,`Replaces them with 0`],a:1,e:`The mask finds the fake-missing text, and .loc sets those cells to pd.NA so dropna() can remove them.`},
{id:'5-02',l:'P5',t:'m',q:`What does drop=True do in the last line?`,c:`df = resalePrices.dropna().copy()
df.head(2)
#    quarter        town flat_type   price
# 2  2007-Q2  Ang Mo Kio    3-room  172000
# 3  2007-Q2  Ang Mo Kio    4-room  260000
df = df.reset_index(drop=True)`,o:[`Drops the first row`,`Does not keep the old index as a new column`,`Drops missing values`,`Sorts the index`],a:1,e:`After dropna the index has gaps. reset_index renumbers it 0, 1, 2…, and drop=True throws the old index away.`},
{id:'5-03',l:'P5',t:'m',q:`After the NA rows are gone, how is price made numeric?`,c:`print(resalePrices.dtypes)
# price    str
df = resalePrices.dropna().copy()
df = df.reset_index(drop=True)`,o:[`df['price'].astype(int)`,`int(df['price'])`,`df['price'].str.strip()`,`pd.cut(df['price'])`],a:0,e:`Once only digit strings are left, astype(int) works.`},
{id:'5-04',l:'P5',t:'m',q:`Which code returns the row(s) with the highest price?`,c:`price_mask = (resalePrices.price.str.lower() == "na") | (resalePrices.price.str.lower() == "-")
resalePrices.loc[price_mask, "price"] = pd.NA
df = resalePrices.dropna().copy()
df = df.reset_index(drop=True)
df['price'] = df['price'].astype(int)
# columns: quarter, town, flat_type, price`,o:[`df.price.max()`,`df.loc[df.price == df.price.max()]`,`df.sort_values('price')`,`df.head(1)`],a:1,e:`df.price.max() gives only the number. Putting it in a condition inside .loc returns the full row.`},
{id:'5-05',l:'P5',t:'m',q:`After the fix it has 25 values. What was the fix?`,c:`df.town.unique()
# ['Ang Mo Kio', 'Bedok', ..., 'Central', ...,
#  'Yishun', 'ANG MO KIO', 'BEDOK', ...,
#  'CENTRAL AREA', ..., 'YISHUN']
# Length: 50`,o:[`df.town.str.strip()`,`df.town.str.upper(), then replace(['CENTRAL AREA'], 'CENTRAL')`,`df.town.unique()`,`drop_duplicates()`],a:1,e:`Uppercase merges the case versions, then 'CENTRAL AREA' is renamed to 'CENTRAL'. 50 → 25.`},
{id:'5-06',l:'P5',t:'m',q:`df.describe(include="all") is different from df.describe() because it…`,c:`price_mask = (resalePrices.price.str.lower() == "na") | (resalePrices.price.str.lower() == "-")
resalePrices.loc[price_mask, "price"] = pd.NA
df = resalePrices.dropna().copy()
df = df.reset_index(drop=True)
df['price'] = df['price'].astype(int)
# columns: quarter, town, flat_type, price`,o:[`Also summarises text columns (count, unique, top, freq)`,`Shows more decimals`,`Drops NaN`,`Only shows the mean`],a:0,e:`By default describe() covers numbers only. include="all" adds the object/text columns too.`},
{id:'5-07',l:'P5',t:'m',q:`Which flat type has the highest mean price?`,c:`price_mask = (resalePrices.price.str.lower() == "na") | (resalePrices.price.str.lower() == "-")
resalePrices.loc[price_mask, "price"] = pd.NA
df = resalePrices.dropna().copy()
df = df.reset_index(drop=True)
df['price'] = df['price'].astype(int)
# columns: quarter, town, flat_type, price

df.groupby("flat_type")["price"].mean()
# 2-room       275250.000000
# 3-room       308801.159901
# 4-room       448103.910428
# 5-room       534747.777778
# Executive    575921.682848`,o:[`2-room`,`4-room`,`5-room`,`Executive`],a:3,e:`Executive is about 575,922, then 5-room about 534,748.`},
{id:'5-08',l:'P5',t:'m',q:`What does extract_number("Executive") return?`,c:`def extract_number(s):
  c = s[0:1]
  if c.isdigit():
    return int(c)
  else:
    return np.nan`,o:[`0`,`1`,`np.nan`,`"E"`],a:2,e:`The first character is "E", which is not a digit, so it returns NaN.
extract_number("4-room") returns 4.`},
{id:'5-09',l:'P5',t:'m',q:`Why axis=1 in the last line?`,c:`def extract_number(s):
  c = s[0:1]
  if c.isdigit():
    return int(c)
  else:
    return np.nan

def price_per_rm(row):
  room = extract_number(row['flat_type'])
  if np.isnan(room):
    return np.nan
  else:
    return row['price']/room

df["price_per_room"] = df.apply(price_per_rm, axis=1)`,o:[`To apply the function down each column`,`To pass each ROW into the function, which needs both flat_type and price`,`To speed it up`,`To skip NaN`],a:1,e:`price_per_rm(row) reads row['flat_type'] and row['price'], so it must get one row at a time: axis=1.`},
{id:'5-10',l:'P5',t:'m',q:`How many total_bedrooms values are missing?`,c:`url = 'https://raw.githubusercontent.com/ageron/handson-ml/master/datasets/housing/housing.csv'
df = pd.read_csv(url)   # California housing
print(df.shape)   # (20640, 10)
# columns: longitude, latitude,
#  housing_median_age, total_rooms,
#  total_bedrooms, population, households,
#  median_income, median_house_value,
#  ocean_proximity (text)

df.info()
# RangeIndex: 20640 entries
# total_bedrooms   20433 non-null  float64
# (all other columns 20640 non-null)`,o:[`0`,`207`,`433`,`20,433`],a:1,e:`20,640 − 20,433 = 207 missing. df.info() shows the non-null counts.`},
{id:'5-11',l:'P5',t:'m',q:`What sizes does the last line give?`,c:`url = 'https://raw.githubusercontent.com/ageron/handson-ml/master/datasets/housing/housing.csv'
df = pd.read_csv(url)   # California housing
print(df.shape)   # (20640, 10)
# columns: longitude, latitude,
#  housing_median_age, total_rooms,
#  total_bedrooms, population, households,
#  median_income, median_house_value,
#  ocean_proximity (text)

X_train, X_test = train_test_split(df, test_size=0.2, random_state=42)`,o:[`16,512 train / 4,128 test`,`15,480 / 5,160`,`10,320 / 10,320`,`18,576 / 2,064`],a:0,e:`20% of 20,640 = 4,128 test, leaving 16,512 train.`},
{id:'5-12',l:'P5',t:'m',q:`median_income = 4.5. Which income_cat does it get?`,c:`df["income_cat"] = pd.cut(df["median_income"],
                         bins=[0., 1.5, 3.0, 4.5, 6., np.inf],
                         labels=[1, 2, 3, 4, 5])`,o:[`2`,`3`,`4`,`5`],a:1,e:`Bins include the right edge: (3.0, 4.5] is category 3. 4.5 sits on the edge, so it is still 3.`},
{id:'5-13',l:'P5',t:'m',q:`Why make income_cat before splitting?`,c:`url = 'https://raw.githubusercontent.com/ageron/handson-ml/master/datasets/housing/housing.csv'
df = pd.read_csv(url)   # California housing
print(df.shape)   # (20640, 10)
# columns: longitude, latitude,
#  housing_median_age, total_rooms,
#  total_bedrooms, population, households,
#  median_income, median_house_value,
#  ocean_proximity (text)

df["income_cat"] = pd.cut(df["median_income"],
    bins=[0., 1.5, 3.0, 4.5, 6., np.inf],
    labels=[1, 2, 3, 4, 5])
strat_train_set, strat_test_set = train_test_split(
    df, test_size=0.2, shuffle=True,
    stratify=df['income_cat'])`,o:[`To scale income`,`So the split can be stratified by income group (stratify needs categories)`,`To remove outliers`,`To one-hot encode it`],a:1,e:`stratify=df['income_cat'] keeps the same income mix in train and test. A continuous number cannot be stratified directly.`},
{id:'5-14',l:'P5',t:'m',q:`What does the comparison show?`,c:`df["income_cat"] = pd.cut(df["median_income"],
    bins=[0., 1.5, 3.0, 4.5, 6., np.inf],
    labels=[1, 2, 3, 4, 5])
strat_train_set, strat_test_set = train_test_split(
    df, test_size=0.2, shuffle=True,
    stratify=df['income_cat'])
X_train, X_test = train_test_split(df, test_size=0.2, random_state=42)
# income_cat proportions in the test set:
#     Overall  Stratified  Random
# 1  0.039826    0.039971  0.040213
# 2  0.318847    0.318798  0.324370
# 3  0.350581    0.350533  0.358527
# Rand. %error: 0.97, 1.73, 2.27
# Strat. %error: 0.36, -0.02, -0.01`,o:[`Random and stratified are the same`,`Stratified matches the overall proportions closely; random sampling is more skewed`,`Random is better`,`Neither matches`],a:1,e:`compare_props shows a much smaller % error for stratified than for random.`},
{id:'5-15',l:'P5',t:'m',q:`Why the last line?`,c:`df["income_cat"] = pd.cut(df["median_income"],
    bins=[0., 1.5, 3.0, 4.5, 6., np.inf],
    labels=[1, 2, 3, 4, 5])
strat_train_set, strat_test_set = train_test_split(
    df, test_size=0.2, shuffle=True,
    stratify=df['income_cat'])
housing = strat_train_set.copy()`,o:[`To make it faster`,`So you can experiment without changing the training set`,`To remove the test set`,`To shuffle it`],a:1,e:`.copy() gives a separate DataFrame, so your experiments do not touch strat_train_set.`},
{id:'5-16',l:'P5',t:'m',q:`Which attribute has the strongest correlation with median_house_value?`,c:`corr_matrix = housing.corr(numeric_only=True)
corr_matrix['median_house_value'].sort_values(ascending=False)`,o:[`total_rooms (0.13)`,`median_income (0.69)`,`bedrooms_per_room (-0.25)`,`latitude (-0.14)`],a:1,e:`median_income is 0.687, by far the highest. Richer districts have pricier homes.`},
{id:'5-17',l:'P5',t:'m',q:`How is rooms_per_household made?`,c:`url = 'https://raw.githubusercontent.com/ageron/handson-ml/master/datasets/housing/housing.csv'
df = pd.read_csv(url)   # California housing
print(df.shape)   # (20640, 10)
# columns: longitude, latitude,
#  housing_median_age, total_rooms,
#  total_bedrooms, population, households,
#  median_income, median_house_value,
#  ocean_proximity (text)`,o:[`total_rooms / households`,`households / total_rooms`,`total_bedrooms / total_rooms`,`population / households`],a:0,e:`rooms_per_household = total_rooms / households.
bedrooms_per_room = total_bedrooms / total_rooms. population_per_household = population / households.`},
{id:'5-18',l:'P5',t:'m',q:`Why alpha=0.1 in the last line?`,c:`housing = strat_train_set.copy()
# longitude, latitude = location of each district
housing.plot(kind='scatter', x='longitude', y='latitude', alpha=0.1)`,o:[`Smaller dots`,`See-through dots, so dense areas show up darker`,`Hides outliers`,`Adds colour`],a:1,e:`alpha is transparency. Overlapping dots build up, which shows where districts are crowded.`},
{id:'5-19',l:'P5',t:'m',q:`Which line gets rid of the whole total_bedrooms attribute?`,c:`housing_new = strat_train_set.copy()
housing_new.info()
# 16512 entries
# total_bedrooms     16347 non-null  float64
# ocean_proximity    16512 non-null  object
# (all other columns 16512 non-null)`,o:[`housing_new.dropna(subset=['total_bedrooms'])`,`housing_new.drop('total_bedrooms', axis=1)`,`housing_new.fillna({'total_bedrooms': median})`,`housing_new.isna()`],a:1,e:`drop(column, axis=1) removes the column. dropna(subset=...) removes the rows with missing values, and fillna fills them in.`},
{id:'5-20',l:'P5',t:'m',q:`Why drop ocean_proximity before imputer.fit?`,c:`housing_new = strat_train_set.copy()
housing_new.info()
# 16512 entries
# total_bedrooms     16347 non-null  float64
# ocean_proximity    16512 non-null  object
# (all other columns 16512 non-null)

imputer = SimpleImputer(strategy='median')
housing_num = housing_new.drop('ocean_proximity', axis=1)
imputer.fit(housing_num)`,o:[`It has missing values`,`SimpleImputer(strategy='median') needs numbers, and ocean_proximity is text`,`It is the target`,`It is a duplicate`],a:1,e:`You cannot take the median of text, so the imputer gets numeric columns only.`},
{id:'5-21',l:'P5',t:'m',q:`What is in imputer.statistics_?`,c:`imputer = SimpleImputer(strategy='median')
housing_num = housing_new.drop('ocean_proximity', axis=1)
imputer.fit(housing_num)
imputer.statistics_
# array([-1.1849e+02, 3.4250e+01, 2.9000e+01,
#   2.1300e+03, 4.3500e+02, 1.1670e+03,
#   4.1000e+02, 3.5344e+00, 1.8000e+05,
#   3.0000e+00])`,o:[`The means`,`The median of each column, learned by fit()`,`The missing counts`,`The scaled data`],a:1,e:`fit() computes the medians and stores them in statistics_. transform() then fills the gaps with them.`},
{id:'5-22',l:'P5',t:'m',q:`What number does INLAND get?`,c:`encoder = LabelEncoder()
ocean_proximity_encoded = encoder.fit_transform(housing_new["ocean_proximity"])
print(encoder.classes_)
# ['<1H OCEAN' 'INLAND' 'ISLAND' 'NEAR BAY' 'NEAR OCEAN']`,o:[`0`,`1`,`2`,`4`],a:1,e:`LabelEncoder numbers the classes in sorted order: <1H OCEAN = 0, INLAND = 1, ISLAND = 2, …`},
{id:'5-23',l:'P5',t:'m',q:`The last line returns a sparse matrix. How does the lab see it as a table?`,c:`encoder = OneHotEncoder()
ocean_prox_1hot = encoder.fit_transform(housing_new[["ocean_proximity"]])`,o:[`.values`,`.toarray(), then pd.DataFrame`,`.tolist()`,`.head()`],a:1,e:`A sparse matrix stores only the non-zero values. .toarray() makes it a normal array.`},
{id:'5-24',l:'P5',t:'m',q:`How many columns does housing_prepared have?`,c:`housing_num = housing_new.drop('ocean_proximity', axis=1)
# housing_num has 10 numeric columns
# ocean_proximity has 5 categories
num_attribs = list(housing_num)
cat_attribs = ["ocean_proximity"]
full_pipeline = ColumnTransformer([
        ("num", num_pipeline, num_attribs),
        ("cat", OneHotEncoder(), cat_attribs),
])
housing_prepared = full_pipeline.fit_transform(housing)`,o:[`10`,`11`,`15`,`16`],a:2,e:`10 numeric + 5 one-hot columns = 15. The lab printed (16512, 15).`},
{id:'5-25',l:'P5',t:'m',q:`What does the num_pipeline do, in order?`,c:`num_pipeline = Pipeline([
    ('imputer', SimpleImputer(strategy="median")),
    ('std_scaler', StandardScaler()),
])`,o:[`Scale, then fill missing values`,`Fill missing values with the median, then standardise`,`One-hot encode, then scale`,`Only scale`],a:1,e:`Pipeline steps run top to bottom: impute first, then StandardScaler.`},
{id:'5-26',l:'P5',t:'s',q:`Write code to clean the HDB price column: turn "na" and "-" into missing, drop those rows, reset the index and convert price to int.`,c:`resalePrices = pd.read_csv('HDB media resale prices.csv')
resalePrices.head(6)
#    quarter        town  flat_type   price
# 0  2007-Q2  Ang Mo Kio     1-room      na
# 1  2007-Q2  Ang Mo Kio     2-room       -
# 2  2007-Q2  Ang Mo Kio     3-room  172000
# 3  2007-Q2  Ang Mo Kio     4-room  260000
# 4  2007-Q2  Ang Mo Kio     5-room  372000
# 5  2007-Q2  Ang Mo Kio  Executive       -`,a:`price_mask = (resalePrices.price.str.lower() == "na") | (resalePrices.price.str.lower() == "-")
resalePrices.loc[price_mask, "price"] = pd.NA
df = resalePrices.dropna().copy()
df = df.reset_index(drop=True)
df['price'] = df['price'].astype(int)`,k:[`Mask with str.lower() == "na" or "-"`,`Set them to pd.NA`,`dropna().copy()`,`reset_index(drop=True)`,`astype(int)`]},
{id:'5-27',l:'P5',t:'s',q:`Give the 3 ways the lab handles missing total_bedrooms, with code for each.`,c:`housing_new = strat_train_set.copy()
housing_new.info()
# 16512 entries
# total_bedrooms     16347 non-null  float64
# ocean_proximity    16512 non-null  object
# (all other columns 16512 non-null)`,a:`1. Drop the districts: housing_new.dropna(subset=['total_bedrooms'])
2. Drop the attribute: housing_new.drop('total_bedrooms', axis=1)
3. Fill with the median: median = housing_new['total_bedrooms'].median(); housing_new.fillna({'total_bedrooms': median})`,k:[`dropna(subset=...)`,`drop(..., axis=1)`,`fillna with the median`]},
{id:'5-28',l:'P5',t:'s',q:`Write code to bin median_income into 5 categories and do an 80/20 stratified split on it.`,c:`url = 'https://raw.githubusercontent.com/ageron/handson-ml/master/datasets/housing/housing.csv'
df = pd.read_csv(url)   # California housing
print(df.shape)   # (20640, 10)
# columns: longitude, latitude,
#  housing_median_age, total_rooms,
#  total_bedrooms, population, households,
#  median_income, median_house_value,
#  ocean_proximity (text)`,a:`df["income_cat"] = pd.cut(df["median_income"], bins=[0., 1.5, 3.0, 4.5, 6., np.inf], labels=[1, 2, 3, 4, 5])
strat_train_set, strat_test_set = train_test_split(df, test_size=0.2, shuffle=True, stratify=df['income_cat'])`,k:[`pd.cut with the 5 bins`,`labels 1 to 5`,`test_size=0.2`,`stratify=df['income_cat']`]},

{id:'5M01',l:'P5',t:'m',q:`In P5 (California housing), which are true about median_income?`,c:`corr_matrix['median_house_value'].sort_values(ascending=False)
# median_house_value  1.000000
# median_income       0.686635
# total_rooms         0.130769
# ...
df["income_cat"] = pd.cut(df["median_income"],
    bins=[0., 1.5, 3.0, 4.5, 6., np.inf],
    labels=[1, 2, 3, 4, 5])
strat_train_set, strat_test_set = train_test_split(
    df, test_size=0.2, shuffle=True,
    stratify=df['income_cat'])`,o:[`It has the strongest correlation with median_house_value`,`It was grouped into income_cat for a stratified split`,`It is the target (y)`,`It is a categorical text column`],a:[0,1],e:`P5: median_income has the strongest correlation with house value, so it's a strong feature.
It was cut into income_cat with pd.cut so the test set keeps the same income mix.
The target is median_house_value.`},
{id:'5M02',l:'P5',t:'m',q:`What does a Pipeline do (P5 extra)?`,c:`num_pipeline = Pipeline([
        ('imputer', SimpleImputer(strategy="median")),
        ('std_scaler', StandardScaler()),
])
housing_num_tr = num_pipeline.fit_transform(housing_num)`,o:[`Chains steps like fill → scale → model`,`Runs the same steps in the same order on train and test`,`Removes the need for a test set`,`Picks the best model for you`],a:[0,1],e:`A Pipeline chains preprocessing steps so they always run in order and are applied the same way to train and test data.
You still need a test set, and it does not choose the model.`},
// ---------- P6 ----------
{id:'6-01',l:'P6',t:'m',q:`What relationship does the scatter plot show?`,c:`df = pd.read_csv('SimpleLinearRegressionData.csv',
                 index_col="Year")
print(df.head())
#       Rates  Mortgage
# Year
# 1988   10.3    183800
# 1989   10.3    163200
# 1990   10.1    174900
# 1991    9.3    213500
# 1992    8.4    202900

df.plot.scatter(title="Plot of Rates vs Mortgages", x="Rates", y="Mortgage", color="red")`,o:[`No relationship`,`Linear but inversely proportional (rates up, mortgage down)`,`Exponential`,`Positive`],a:1,e:`The points slope downward, which is why the coefficient is negative (-32,518).`},
{id:'6-02',l:'P6',t:'m',q:`What do the last two lines do?`,c:`df = pd.read_csv('SimpleLinearRegressionData.csv',
                 index_col="Year")
print(df.head())
#       Rates  Mortgage
# Year
# 1988   10.3    183800
# 1989   10.3    163200
# 1990   10.1    174900
# 1991    9.3    213500
# 1992    8.4    202900

coefficients = np.polyfit(df["Rates"], df["Mortgage"], 1)
p = np.poly1d(coefficients)`,o:[`Fit a straight best-fit line, then turn its coefficients into a function you can call`,`Draw a histogram`,`Scale the data`,`Split the data`],a:0,e:`polyfit with degree 1 returns [slope, intercept] by least squares. poly1d makes p(x) so you can compute the line's y values.`},
{id:'6-03',l:'P6',t:'m',q:`The curve looks jagged. How does the lab make it smooth?`,c:`x = np.array([2, 3, 4, 5, 6, 7, 7, 8, 9, 11, 12])
y = np.array([18, 16, 15, 17, 20, 23, 25, 28, 31, 30, 29])
model = np.poly1d(np.polyfit(x, y, 3))
plt.scatter(x, y)
plt.plot(x, model(x), color='red')`,o:[`Use degree 10`,`Plot it on more points: x1 = np.linspace(1, 13, num=100), then model(x1)`,`Sort y`,`Use plt.hist`],a:1,e:`With only 11 x-values you see straight pieces. 100 evenly spaced points make a smooth curve.`},
{id:'6-04',l:'P6',t:'m',q:`Why rates = df[["Rates"]] (or .values.reshape(-1, 1)) before model.fit?`,c:`df = pd.read_csv('SimpleLinearRegressionData.csv',
                 index_col="Year")
print(df.head())
#       Rates  Mortgage
# Year
# 1988   10.3    183800
# 1989   10.3    163200
# 1990   10.1    174900
# 1991    9.3    213500
# 1992    8.4    202900

rates = df[["Rates"]]
mortgage = df[["Mortgage"]]
model = LinearRegression()
model.fit(rates, mortgage)`,o:[`To sort it`,`scikit-learn needs X as 2-D: many rows, one feature each`,`To remove NaN`,`To make it faster`],a:1,e:`df["Rates"].values is 1-D. reshape(-1, 1) or double brackets gives a 2-D table of shape (n, 1).`},
{id:'6-05',l:'P6',t:'m',q:`What is the predicted mortgage at a rate of 8.0?`,c:`rates = df[["Rates"]]
mortgage = df[["Mortgage"]]
model = LinearRegression()
model.fit(rates, mortgage)
print("Equation y={0:.2f}*x + {1:.2f}".format(model.coef_[0][0], model.intercept_[0]))
# Equation y=-32518.17*x + 501105.72`,o:[`About 260,145`,`About 240,960`,`About 501,106`,`About 225,000`],a:1,e:`-32518.17 × 8 + 501105.72 ≈ 240,960. The lab printed 240960.40.`},
{id:'6-06',l:'P6',t:'m',q:`How do you get β1 (slope) and β0 (intercept) from the fitted model?`,c:`rates = df[["Rates"]]
mortgage = df[["Mortgage"]]
model = LinearRegression()
model.fit(rates, mortgage)`,o:[`model.slope, model.b0`,`model.coef_ and model.intercept_`,`model.params`,`model.score()`],a:1,e:`coef_ = slope(s) and intercept_ = β0. The trailing underscore means "learned from data".`},
{id:'6-07',l:'P6',t:'m',q:`Why np.array([[8.0]]) and not 8.0?`,c:`rates = df[["Rates"]]
mortgage = df[["Mortgage"]]
model = LinearRegression()
model.fit(rates, mortgage)
test_rate = np.array([[8.0]])
predicted_mortgage = model.predict(test_rate)[0][0]`,o:[`Habit`,`predict needs 2-D input, the same shape as X during fit`,`To round`,`It is faster`],a:1,e:`One sample with one feature = [[8.0]]. A plain number gives an error.`},
{id:'6-08',l:'P6',t:'m',q:`What does the last line compute?`,c:`rates = df[["Rates"]]
mortgage = df[["Mortgage"]]
model = LinearRegression()
model.fit(rates, mortgage)
rss = np.sum((model.predict(rates) - mortgage)**2)`,o:[`R²`,`SSE (sum of squared errors)`,`MSE`,`RMSE`],a:1,e:`It squares each error and adds them up. Lower SSE means smaller errors. MSE = SSE / n, and RMSE = the square root of MSE.`},
{id:'6-09',l:'P6',t:'m',q:`What does the lab say about this result?`,c:`rates = df[["Rates"]]
mortgage = df[["Mortgage"]]
model = LinearRegression()
model.fit(rates, mortgage)
r2 = r2_score(mortgage, model.predict(rates))
print("R Squared: {0:.2f}".format(r2))
# R Squared: 0.82`,o:[`Poor model`,`Very good: R² goes from 0 (worst) to 1 (best)`,`82 errors`,`Overfitting`],a:1,e:`0.82 is good. The scatter plot already showed a linear relationship. Argument order: (y_true, y_pred).`},
{id:'6-10',l:'P6',t:'m',q:`This gave R² 0.85 (vs 0.82 for a straight line). What does include_bias=False mean?`,c:`rates = df[["Rates"]]
mortgage = df[["Mortgage"]]
model = LinearRegression()
model.fit(rates, mortgage)
poly = PolynomialFeatures(degree=3, include_bias=False)
poly_features = poly.fit_transform(rates)
poly_model = LinearRegression()
poly_model.fit(poly_features, mortgage)`,o:[`Remove the squared terms`,`Do not add a column of 1s, because LinearRegression already fits the intercept`,`Force the intercept to 0`,`Scale the features`],a:1,e:`The bias column (all 1s) would duplicate the intercept. The lab's comment: don't force the y-intercept to equal zero.`},
{id:'6-11',l:'P6',t:'m',q:`R² = 0.32 and adjusted R² = 0.31. Why is adjusted R² lower?`,c:`df = pd.read_csv('InsuranceClaim.csv')
# 4 columns, in this order:
#   ASG (severity of illness), AGE,
#   LOS (length of stay), CLAIM (amount)

model.fit(df.iloc[:, :3], df.iloc[:, 3])
r2 = r2_score(df.iloc[:, 3], model.predict(df.iloc[:, :3]))
adjusted_r2 = 1 - ((1-r2) * (df.shape[0]-1)) / (df.shape[0]-df.shape[1]-1)`,o:[`It is a mistake`,`Adjusted R² penalises the number of input variables`,`It uses the test set`,`It rounds down`],a:1,e:`Adjusted R² = 1 − (1 − R²)(n − 1)/(n − p − 1). More inputs (p) push it down, so useless inputs are punished.`},
{id:'6-12',l:'P6',t:'m',q:`What does the last line use as X and y?`,c:`df = pd.read_csv('InsuranceClaim.csv')
# 4 columns, in this order:
#   ASG (severity of illness), AGE,
#   LOS (length of stay), CLAIM (amount)

model = LinearRegression()
model.fit(df.iloc[:, :3], df.iloc[:, 3])`,o:[`The first 3 columns as X and column 3 (CLAIM) as y`,`3 rows`,`Columns 3 onward as X`,`Every column as X`],a:0,e:`:3 = columns 0, 1, 2 (ASG, AGE, LOS). Column 3 is the claim amount, the target.`},
{id:'6-13',l:'P6',t:'m',q:`What does cross_val_score return here?`,c:`df = pd.read_csv('InsuranceClaim.csv')
# 4 columns, in this order:
#   ASG (severity of illness), AGE,
#   LOS (length of stay), CLAIM (amount)

kf = KFold(n_splits=5, shuffle=True, random_state=32)
reg = LinearRegression()
cv_scores = cross_val_score(reg, df.iloc[:, :3], df.iloc[:, 3], cv=kf, scoring="r2")`,o:[`One R²`,`5 R² scores, one per fold`,`5 predictions`,`A fitted model`],a:1,e:`KFold with n_splits=5 gives 5 folds, so 5 scores. The lab then prints np.mean(cv_scores).`},
{id:'6-14',l:'P6',t:'m',q:`How many features does X have after the last line?`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)

X = df.iloc[:, 0:13]   # 13 features
y = df.iloc[:, 13]
X = MinMaxScaler().fit_transform(X)
X = PolynomialFeatures(degree=2,
      include_bias=False).fit_transform(X)`,o:[`26`,`91`,`104`,`169`],a:2,e:`13 originals + 13 squares + 78 pairs (13 × 12 / 2) = 104.`},
{id:'6-15',l:'P6',t:'m',q:`What is the problem?`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)
X = df.iloc[:, 0:13]
y = df.iloc[:, 13]
## Never do this in real ML project.
X = MinMaxScaler().fit_transform(X)
X = PolynomialFeatures(degree=2,
      include_bias=False).fit_transform(X)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, random_state=42)

lr = LinearRegression().fit(X_train, y_train)
# Training set score: 0.94
# Test set score: 0.78`,o:[`Underfitting`,`Overfitting`,`Leakage only`,`Perfect`],a:1,e:`A big gap between train and test means the model memorised the training data. Regularisation helps.`},
{id:'6-16',l:'P6',t:'m',q:`What does a bigger alpha do?`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)
X = df.iloc[:, 0:13]
y = df.iloc[:, 13]
## Never do this in real ML project.
X = MinMaxScaler().fit_transform(X)
X = PolynomialFeatures(degree=2,
      include_bias=False).fit_transform(X)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, random_state=42)

ridge01 = Ridge(alpha=0.1).fit(X_train, y_train)
# train 0.92, test 0.82, features 104
ridge1 = Ridge(alpha=1).fit(X_train, y_train)
# train 0.87, test 0.81, features 104
ridge10 = Ridge(alpha=10).fit(X_train, y_train)
# train 0.77, test 0.73, features 104`,o:[`Raises the train score`,`Shrinks the coefficients more, so the model is simpler and the train score drops`,`Removes features`,`Has no effect`],a:1,e:`Alpha is the penalty strength. Too big (10) starts to underfit. Ridge kept all 104 features at every alpha.`},
{id:'6-17',l:'P6',t:'m',q:`What is wrong at alpha 1.0?`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)
X = df.iloc[:, 0:13]
y = df.iloc[:, 13]
## Never do this in real ML project.
X = MinMaxScaler().fit_transform(X)
X = PolynomialFeatures(degree=2,
      include_bias=False).fit_transform(X)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, random_state=42)

lasso00001 = Lasso(alpha=0.0001).fit(X_train, y_train)
# train 0.94, test 0.78, features used 102
lasso001 = Lasso(alpha=0.01).fit(X_train, y_train)
# train 0.89, test 0.80, features used 34
lasso1 = Lasso(alpha=1.0).fit(X_train, y_train)
# train 0.27, test 0.26, features used 3`,o:[`Overfitting`,`Underfitting: too strong a penalty removed almost every feature`,`Leakage`,`Nothing`],a:1,e:`Lasso can set coefficients to exactly 0. At alpha 1 only 3 are left, and both scores are low.`},
{id:'6-18',l:'P6',t:'m',q:`Which model can set coefficients to EXACTLY zero (feature selection)?`,c:`print("Number of features used: {}".format(np.sum(model.coef_ != 0)))
# LinearRegression: 104   Ridge(alpha=10): 104
# Lasso(alpha=0.01): 34   Lasso(alpha=1.0): 3`,o:[`LinearRegression`,`Ridge`,`Lasso`,`KFold`],a:2,e:`Lasso (L1) can zero them out, as shown by "Number of features used" dropping. Ridge (L2) only shrinks them.`},
{id:'6-19',l:'P6',t:'m',q:`Why does the lab comment "Never do this in real ML project"?`,c:`column_names = ['CRIM', 'ZN', 'INDUS', 'CHAS',
  'NOX', 'RM', 'AGE', 'DIS', 'RAD', 'TAX',
  'PTRATIO', 'B', 'LSTAT', 'MEDV']
df = pd.read_csv('housing.csv', delimiter=r"\\s+",
                 header=None, names=column_names)
# MEDV = median home value (the target)

X = df.iloc[:, 0:13]
## Never do this in real ML project. Here we fit the scalar to entire dataset
X = MinMaxScaler().fit_transform(X)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=42)`,o:[`It is slow`,`Data leakage: the test data influences the scaler`,`MinMaxScaler is wrong for regression`,`It deletes rows`],a:1,e:`Fit scalers on the training data only, then transform the test data. Fitting on everything leaks test information.`},
{id:'6-20',l:'P6',t:'m',q:`What does the lab notice in this plot?`,c:`plt.plot(ridge1.coef_, 's', label="Ridge alpha=1")
plt.plot(ridge10.coef_, '^', label="Ridge alpha=10")
plt.plot(ridge01.coef_, 'v', label="Ridge alpha=0.1")
plt.plot(lr.coef_, 'o', label="LinearRegression")
plt.ylabel("Coefficient magnitude")`,o:[`Ridge coefficients are larger`,`Non-regularised coefficients are much larger than Ridge's`,`They are the same`,`Ridge has more zeros`],a:1,e:`Regularisation keeps the coefficients small. Bigger alpha means smaller coefficients.`},
{id:'6-21',l:'P6',t:'s',q:`Write code to train LinearRegression on Rates → Mortgage, print the equation and the R², and predict at a rate of 8.0.`,c:`df = pd.read_csv('SimpleLinearRegressionData.csv',
                 index_col="Year")
print(df.head())
#       Rates  Mortgage
# Year
# 1988   10.3    183800
# 1989   10.3    163200
# 1990   10.1    174900
# 1991    9.3    213500
# 1992    8.4    202900`,a:`rates = df[["Rates"]]
mortgage = df[["Mortgage"]]
model = LinearRegression()
model.fit(rates, mortgage)
print("Equation y={0:.2f}*x + {1:.2f}".format(model.coef_[0][0], model.intercept_[0]))
print(r2_score(mortgage, model.predict(rates)))
print(model.predict(np.array([[8.0]]))[0][0])`,k:[`2-D X (double brackets)`,`fit`,`coef_ and intercept_`,`r2_score(y_true, y_pred)`,`predict with [[8.0]]`]},
{id:'6-22',l:'P6',t:'s',q:`Compare the lab's LinearRegression, Ridge and Lasso results on Boston. Which would you pick, and why?`,c:`# Boston, 104 features (degree 2):
# LinearRegression  train 0.94 test 0.78
# Ridge alpha=0.1   train 0.92 test 0.82
# Ridge alpha=1     train 0.87 test 0.81
# Ridge alpha=10    train 0.77 test 0.73
# Lasso alpha=0.01  train 0.89 test 0.80 (34 features)
# Lasso alpha=1.0   train 0.27 test 0.26 (3 features)`,a:`LR: train 0.94, test 0.78, so it overfits.
Ridge 0.1: 0.92 / 0.82, the best test score, still using 104 features.
Lasso 0.01: 0.89 / 0.80 with only 34 features, so simpler.
Lasso 1.0: 0.27 / 0.26, underfitting.
Pick Ridge alpha 0.1 for the best test score, or Lasso 0.01 if you want fewer features.`,k:[`LR overfits (gap)`,`Ridge 0.1 best test 0.82`,`Lasso removes features (34)`,`Too-big alpha underfits`]},
{id:'6-23',l:'P6',t:'s',q:`Write the adjusted R² formula and say what n and p are.`,c:`df = pd.read_csv('InsuranceClaim.csv')
# 4 columns, in this order:
#   ASG (severity of illness), AGE,
#   LOS (length of stay), CLAIM (amount)
# R Squared: 0.32`,a:`Adjusted R² = 1 − (1 − R²)(n − 1) / (n − p − 1)
n = number of samples, p = number of input variables. It goes down when useless inputs are added.`,k:[`The formula`,`n = samples`,`p = inputs`,`Penalises extra inputs`]},

{id:'6M01',l:'P6',t:'m',q:`Which of these are still linear regression (L6 slide 8)?`,o:[`y = β₀ + β₁x`,`y = β₀ + β₁x²`,`y = β₀ + β₁²x`,`y = β₀ + β₁²x₁ + β₂x₂`],a:[0,1],e:`Linear means linear in the β's, not in x.
x² is fine (it's just a new column), but β² is not allowed.
So polynomial regression is still a linear model.`},
{id:'6M02',l:'P6',t:'m',q:`Ridge vs Lasso. Which are true?`,o:[`Lasso can make some coefficients exactly 0`,`Bigger α = stronger penalty = simpler model`,`Ridge drops features by setting them to exactly 0`,`The intercept β₀ is penalised too`],a:[0,1],e:`Lasso (L1) can shrink coefficients to exactly 0, so it drops features (P6: 34 of 104 kept at α = 0.01).
Ridge only shrinks; it never hits exactly 0. β₀ is not penalised (L6 slide 18).
Example: Lasso(alpha=0.01).fit(X_train, y_train)`},
// ---------- P7 ----------
{id:'7-01',l:'P7',t:'m',q:`Why map {'ham': 0, 'spam': 1}?`,c:`df = pd.read_csv(data_url, sep='\\t')   # SMS data
# columns: label, message, length, punct
df['label'].value_counts()
# ham     4825
# spam     747

labelmap = {'ham': 0, 'spam': 1}
df['label'] = df['label'].map(labelmap)`,o:[`Text cannot be stored`,`scikit-learn metrics treat 1 as the positive class, and we want to detect spam`,`To balance the data`,`To make TF-IDF work`],a:1,e:`By default the metrics assume positive = 1. Our task is finding spam, so spam = 1.`},
{id:'7-02',l:'P7',t:'m',q:`4825 of 5572 messages are ham (86.6%). What does this mean?`,c:`df = pd.read_csv(data_url, sep='\\t')   # SMS data
# columns: label, message, length, punct
df['label'].value_counts()
# ham     4825
# spam     747`,o:[`The model is 86.6% accurate`,`Any model must beat 86.6% accuracy, because always saying "ham" already gets that`,`The data has no spam`,`We should drop the ham`],a:1,e:`The data is imbalanced. A model that always says ham scores 86.6%, so accuracy alone is misleading.`},
{id:'7-03',l:'P7',t:'m',q:`What do min_df=2 and stop_words='english' do?`,c:`X = df['message']
tfidf_vect = TfidfVectorizer(stop_words='english', min_df=2)
X_train_vect = tfidf_vect.fit_transform(X_train)`,o:[`Keep only words that appear in at least 2 messages, and remove common words like "the" and "is"`,`Keep 2 words`,`Lowercase only`,`Remove numbers`],a:0,e:`It also lowercases and removes punctuation by default. The vocabulary size (3399) becomes the number of features.`},
{id:'7-04',l:'P7',t:'m',q:`Which is correct for the test set?`,c:`tfidf_vect = TfidfVectorizer(stop_words='english', min_df=2)
X_train_vect = tfidf_vect.fit_transform(X_train)`,o:[`X_test_vect = tfidf_vect.fit_transform(X_test)`,`X_test_vect = tfidf_vect.transform(X_test)`,`tfidf_vect.fit(X_test)`,`Use the raw text`],a:1,e:`Use the vectorizer already fitted on train. Words in the test set that are not in the vocabulary are ignored.
fit_transform on test would leak test data.`},
{id:'7-05',l:'P7',t:'m',q:`What is 3399?`,c:`tfidf_vect = TfidfVectorizer(stop_words='english', min_df=2)
X_train_vect = tfidf_vect.fit_transform(X_train)
print(X_train_vect.shape)   # (4457, 3399)
print(len(tfidf_vect.vocabulary_))   # 3399`,o:[`Messages`,`Vocabulary size = number of features`,`Spam count`,`Characters`],a:1,e:`len(tfidf_vect.vocabulary_) = 3399. Each word in the vocabulary is one column.`},
{id:'7-06',l:'P7',t:'m',q:`Which model setup does the lab use?`,c:`X_train_vect = tfidf_vect.fit_transform(X_train)
X_test_vect = tfidf_vect.transform(X_test)
# label: 0 = ham, 1 = spam`,o:[`LogisticRegression(solver='liblinear', random_state=42)`,`LinearRegression()`,`Lasso(alpha=1)`,`LogisticRegression(multi_class='multinomial')`],a:0,e:`liblinear solver with random_state=42, used for both the spam and digits tasks.`},
{id:'7-07',l:'P7',t:'m',q:`Why use cross_val_score instead of one test accuracy?`,c:`labelmap = {'ham': 0, 'spam': 1}
df['label'] = df['label'].map(labelmap)
X = df['message']
y = df['label']
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42)
tfidf_vect = TfidfVectorizer(stop_words='english', min_df=2)
X_train_vect = tfidf_vect.fit_transform(X_train)
X_test_vect = tfidf_vect.transform(X_test)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)
lr_clf.fit(X_train_vect, y_train)
print(accuracy_score(y_test, lr_clf.predict(X_test_vect)))
# 0.9766816143497757
val_accuracies = cross_val_score(lr_clf, X_train_vect, y_train, cv=5, scoring="accuracy")
# mean 0.9535557367395932`,o:[`It is faster`,`One small test set may be "easy" by luck; 5 folds give a more reliable average`,`It trains a better model`,`It removes overfitting`],a:1,e:`cross_val_score(lr_clf, X_train_vect, y_train, cv=5, scoring="accuracy") gives 5 scores, then you take np.mean.`},
{id:'7-08',l:'P7',t:'m',q:`What is cross_val_predict used for here?`,c:`labelmap = {'ham': 0, 'spam': 1}
df['label'] = df['label'].map(labelmap)
X = df['message']
y = df['label']
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42)
tfidf_vect = TfidfVectorizer(stop_words='english', min_df=2)
X_train_vect = tfidf_vect.fit_transform(X_train)
X_test_vect = tfidf_vect.transform(X_test)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)
y_train_pred = cross_val_predict(lr_clf, X_train_vect, y_train, cv=5)
cm = confusion_matrix(y_train, y_train_pred)`,o:[`To get one score per fold`,`To get a prediction for every training sample, so you can build a confusion matrix`,`To tune alpha`,`To split the data`],a:1,e:`Each sample is predicted by a model that did not see it. Then confusion_matrix(y_train, y_train_pred).`},
{id:'7-09',l:'P7',t:'m',q:`What is the recall?`,c:`y_train_pred = cross_val_predict(lr_clf,
    X_train_vect, y_train, cv=5)
cm = confusion_matrix(y_train, y_train_pred)
#               predicted 0   predicted 1
# actual 0 (ham)    3850            9
# actual 1 (spam)    198          400`,o:[`0.98`,`0.67`,`0.95`,`0.80`],a:1,e:`Recall = TP / (TP + FN) = 400 / 598 = 0.67. The model misses a third of the spam.`},
{id:'7-10',l:'P7',t:'m',q:`What is the precision?`,c:`y_train_pred = cross_val_predict(lr_clf,
    X_train_vect, y_train, cv=5)
cm = confusion_matrix(y_train, y_train_pred)
#               predicted 0   predicted 1
# actual 0 (ham)    3850            9
# actual 1 (spam)    198          400`,o:[`0.98`,`0.67`,`0.80`,`0.95`],a:0,e:`Precision = TP / (TP + FP) = 400 / 409 = 0.98. When it says spam, it is almost always right.`},
{id:'7-11',l:'P7',t:'m',q:`Precision is 0.98 and recall is 0.67. What is F1?`,c:`y_train_pred = cross_val_predict(lr_clf,
    X_train_vect, y_train, cv=5)
cm = confusion_matrix(y_train, y_train_pred)
#               predicted 0   predicted 1
# actual 0 (ham)    3850            9
# actual 1 (spam)    198          400`,o:[`0.67`,`0.8`,`0.98`,`0.83`],a:1,e:`F1 = 2 × P × R / (P + R) = 2 × 0.98 × 0.67 / 1.65 ≈ 0.8.`},
{id:'7-12',l:'P7',t:'m',q:`What error does the model make more often?`,c:`y_train_pred = cross_val_predict(lr_clf,
    X_train_vect, y_train, cv=5)
cm = confusion_matrix(y_train, y_train_pred)
#               predicted 0   predicted 1
# actual 0 (ham)    3850            9
# actual 1 (spam)    198          400`,o:[`False positives (ham called spam)`,`False negatives (spam missed)`,`Equal`,`None`],a:1,e:`FN = 198 vs FP = 9. It is much better at ham, because there are many more ham messages to learn from.`},
{id:'7-13',l:'P7',t:'m',q:`In binary logistic regression, what is the default threshold for decision_function?`,c:`idx = np.where(y_train == 1)[0][0]
sample_X = X_train_vect[idx]
y_score = lr_clf.decision_function(sample_X)`,o:[`0.5`,`0`,`1`,`6`],a:1,e:`decision_function uses 0. predict_proba uses 0.5.`},
{id:'7-14',l:'P7',t:'m',q:`This spam sample is right at threshold 0 but wrong at threshold 6. Why?`,c:`sample_X = X_train_vect[idx]   # a spam (1)
y_score = lr_clf.decision_function(sample_X)

threshold = 0
print((y_score[0] > threshold) == sample_y)   # True
threshold = 6
print((y_score[0] > threshold) == sample_y)   # False`,o:[`Raising the threshold made it a false negative, so recall goes down`,`It became a false positive`,`The model changed`,`Thresholds do not matter`],a:0,e:`A higher threshold means fewer positives. Precision goes up and recall goes down.`},
{id:'7-15',l:'P7',t:'m',q:`What is the last line for?`,c:`y_scores = cross_val_predict(lr_clf, X_train_vect,
    y_train, cv=5, method="decision_function")
precisions, recalls, thresholds = \\
    precision_recall_curve(y_train, y_scores)
threshold_80_recall = thresholds[np.argmin(recalls >= 0.8)]`,o:[`Finding the threshold that gives about 80% recall`,`Finding 80% precision`,`Making 80% of predictions positive`,`Splitting 80/20`],a:0,e:`It finds where recall drops below 0.8, then predicts with y_scores >= that threshold.`},
{id:'7-16',l:'P7',t:'m',q:`After switching to the 80%-recall threshold, what are the new macro recall and accuracy?`,c:`y_scores = cross_val_predict(lr_clf, X_train_vect,
    y_train, cv=5, method="decision_function")
precisions, recalls, thresholds = \\
    precision_recall_curve(y_train, y_scores)
threshold_80_recall = thresholds[np.argmin(recalls >= 0.8)]
y_train_pred_80 = (y_scores >= threshold_80_recall)
print(classification_report(y_train, y_train_pred_80))
# Before (threshold 0):
#   macro avg recall 0.83, accuracy 0.95`,o:[`0.70 and 0.90`,`0.90 and 0.97`,`0.83 and 0.95 (no change)`,`1.00 and 1.00`],a:1,e:`A lower threshold catches more spam (recall up), and accuracy rose to 0.97 too.`},
{id:'7-17',l:'P7',t:'m',q:`What does the ROC curve plot?`,c:`fpr, tpr, thresholds = roc_curve(y_train, y_scores)
plt.plot(fpr, tpr)`,o:[`Precision vs recall`,`True positive rate (recall) vs false positive rate`,`Accuracy vs threshold`,`Loss vs epoch`],a:1,e:`The dashed diagonal is a random classifier. A good one stays far from it, towards the top-left.`},
{id:'7-18',l:'P7',t:'m',q:`Which function gives the area under the ROC curve?`,c:`y_scores = cross_val_predict(lr_clf, X_train_vect,
    y_train, cv=5, method="decision_function")
precisions, recalls, thresholds = \\
    precision_recall_curve(y_train, y_scores)
fpr, tpr, thresholds = roc_curve(y_train, y_scores)`,o:[`roc_curve`,`roc_auc_score(y_train, y_scores)`,`auc_score`,`precision_recall_curve`],a:1,e:`roc_curve gives fpr, tpr and thresholds for plotting. roc_auc_score gives one number.`},
{id:'7-19',l:'P7',t:'m',q:`Why are all those metrics computed on the TRAINING set (with cross-validation)?`,c:`y_train_pred = cross_val_predict(lr_clf, X_train_vect, y_train, cv=5)
print(classification_report(y_train, y_train_pred))
roc_auc_score(y_train, y_scores)
# test set used only at the very end:
lr_clf.score(X_test_vect, y_test)`,o:[`A mistake`,`Tuning is done on validation (CV) data; the test set is used only once at the end`,`The test set is too big`,`Train metrics are more accurate`],a:1,e:`The training set is small, so CV acts as the validation set. Only at the end: lr_clf.fit(...) then lr_clf.score(X_test_vect, y_test).`},
{id:'7-20',l:'P7',t:'m',q:`How many features does X have, and how do you plot one digit?`,c:`digits = load_digits()
# each digit is an 8 x 8 image
X = digits['data']
y = digits['target']
some_digit = X[100]`,o:[`8; plt.plot`,`64; some_digit.reshape(8, 8) then plt.imshow`,`10; plt.hist`,`64; plt.scatter`],a:1,e:`X = digits['data'] has 64 pixel values per row. Reshape to 8 × 8 to draw the image.`},
{id:'7-21',l:'P7',t:'m',q:`What does scikit-learn do under the hood?`,c:`digits = load_digits()
X = digits['data']     # shape (1797, 64)
y = digits['target']   # 0 to 9
X_train, X_test, y_train, y_test = train_test_split(
    X, y, train_size=0.8, shuffle=True, random_state=42)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)
lr_clf.fit(X_train, y_train)
some_digit_scores = lr_clf.decision_function([some_digit])
# 10 scores, one per class`,o:[`Trains 1 multi-class model`,`One-versus-all: trains 10 binary classifiers and picks the class with the highest score`,`Trains 45 pairwise models`,`Gives an error`],a:1,e:`decision_function([some_digit]) returns 10 scores, and np.argmax picks the class.`},
{id:'7-22',l:'P7',t:'m',q:`From this output, which two digits are confused most?`,c:`digits = load_digits()
X = digits['data']     # shape (1797, 64)
y = digits['target']   # 0 to 9
X_train, X_test, y_train, y_test = train_test_split(
    X, y, train_size=0.8, shuffle=True, random_state=42)
y_train_pred = cross_val_predict(lr_clf, X_train, y_train, cv=5)
print(classification_report(y_train, y_train_pred))
#    precision recall f1
# 0     1.00   0.99  0.99
# 1     0.91   0.90  0.91
# 2     0.99   0.97  0.98
# 3     0.94   0.94  0.94
# 4     0.98   0.96  0.97
# 5     0.96   0.95  0.96
# 6     1.00   0.98  0.99
# 7     0.95   0.97  0.96
# 8     0.87   0.92  0.89
# 9     0.90   0.93  0.92`,o:[`3 and 5`,`1 and 8`,`4 and 9`,`0 and 6`],a:1,e:`The lab's answer: 1 and 8 are confused with each other.`},
{id:'7-23',l:'P7',t:'m',q:`Macro average vs weighted average in classification_report:`,c:`print(classification_report(y_train, y_train_pred))
#              precision recall f1  support
# 0               0.95   1.00 0.97   3859
# 1               0.98   0.67 0.79    598
# macro avg       0.96   0.83 0.88   4457
# weighted avg    0.95   0.95 0.95   4457`,o:[`Same thing`,`Macro = plain average over classes; weighted = average weighted by support`,`Macro uses the test set`,`Weighted ignores small classes`],a:1,e:`Macro treats every class equally. Weighted lets big classes count more.`},
{id:'7-24',l:'P7',t:'s',q:`From TP = 400, FN = 198, FP = 9, TN = 3850, calculate recall, precision and F1, and say what the model is bad at.`,c:`y_train_pred = cross_val_predict(lr_clf,
    X_train_vect, y_train, cv=5)
cm = confusion_matrix(y_train, y_train_pred)
#               predicted 0   predicted 1
# actual 0 (ham)    3850            9
# actual 1 (spam)    198          400`,a:`Recall = 400 / (400 + 198) = 0.67
Precision = 400 / (400 + 9) = 0.98
F1 = 2 × 0.98 × 0.67 / (0.98 + 0.67) ≈ 0.8
It misses about a third of the spam (many false negatives), even though accuracy is about 0.95.`,k:[`Recall 0.67`,`Precision 0.98`,`F1 about 0.8`,`Many false negatives; accuracy alone misleads`]},
{id:'7-25',l:'P7',t:'s',q:`Write the TF-IDF and logistic regression steps for the spam data, from split to test accuracy.`,c:`df = pd.read_csv(data_url, sep='\\t')   # SMS data
# columns: label, message, length, punct
df['label'].value_counts()
# ham     4825
# spam     747`,a:`X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
tfidf_vect = TfidfVectorizer(stop_words='english', min_df=2)
X_train_vect = tfidf_vect.fit_transform(X_train)
X_test_vect = tfidf_vect.transform(X_test)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)
lr_clf.fit(X_train_vect, y_train)
y_pred = lr_clf.predict(X_test_vect)
print(accuracy_score(y_test, y_pred))`,k:[`80/20 split`,`fit_transform on train`,`transform on test`,`liblinear, random_state=42`,`accuracy_score(y_test, y_pred)`]},
{id:'7-26',l:'P7',t:'s',q:`Explain the precision/recall trade-off when you change the threshold.`,c:`y_scores = cross_val_predict(lr_clf, X_train_vect,
    y_train, cv=5, method="decision_function")
precisions, recalls, thresholds = \\
    precision_recall_curve(y_train, y_scores)`,a:`Higher threshold: the model says positive less often, so fewer false positives (precision up) but more false negatives (recall down).
Lower threshold: the opposite. You cannot max both, so choose based on which error is worse. The lab chose a threshold for 80% recall.`,k:[`Higher threshold → precision up, recall down`,`Lower → recall up, precision down`,`Pick by which error costs more`]},

{id:'7M01',l:'P7',t:'m',q:`P7 spam model: precision 0.98, recall 0.67, accuracy 0.95. Which are true?`,c:`y_train_pred = cross_val_predict(lr_clf,
    X_train_vect, y_train, cv=5)
cm = confusion_matrix(y_train, y_train_pred)
#               predicted 0   predicted 1
# actual 0 (ham)    3850            9
# actual 1 (spam)    198          400
# accuracy 0.95`,o:[`When it says spam, it's almost always right`,`It misses about a third of the real spam`,`The high accuracy proves the model is great`,`It wrongly flags lots of normal emails as spam`],a:[0,1],e:`Precision 0.98 → few false alarms. Recall 0.67 → it only catches 2 out of 3 spam.
Accuracy looks great only because 86.6% of messages are ham (imbalanced data).`},
{id:'7M02',l:'P7',t:'m',q:`You RAISE the threshold from 0.5 to 0.8. Which happen?`,o:[`Precision goes up`,`Recall goes down`,`More false negatives (missed positives)`,`More false positives (false alarms)`],a:[0,1,2],e:`A stricter threshold means it says 'positive' less often.
Fewer false alarms → precision up. More missed positives (FN) → recall down.
Example: y_pred = (y_scores >= 0.8)`},
// ---------- P7x ----------
{id:'7x01',l:'P7x',t:'m',q:`Which column needs encoding?`,c:`data = pd.read_csv(data_url)   # wine quality
data.info()
# 6497 entries, 13 columns:
# fixed_acidity ... alcohol   float64 (11 cols)
# quality                     int64
# color                       object
data.quality.value_counts()
# 6: 2836   5: 2138   7: 1079   4: 216
# 8: 193    3: 30     9: 5`,o:[`quality`,`color (object type)`,`alcohol`,`pH`],a:1,e:`df.info() shows color as object. The lab uses X = pd.get_dummies(data.drop(['quality'], axis=1)).`},
{id:'7x02',l:'P7x',t:'m',q:`Why split with stratify=y?`,c:`data = pd.read_csv(data_url)   # wine quality
data.info()
# 6497 entries, 13 columns:
# fixed_acidity ... alcohol   float64 (11 cols)
# quality                     int64
# color                       object
data.quality.value_counts()
# 6: 2836   5: 2138   7: 1079   4: 216
# 8: 193    3: 30     9: 5

X = pd.get_dummies(data.drop(['quality'], axis=1))
y = data['quality']
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)`,o:[`Faster`,`The quality classes (3 to 9) are imbalanced, so keep the same mix in train and test`,`To remove outliers`,`It is required`],a:1,e:`Some quality grades are rare. Stratify makes sure each grade appears in both sets in the same proportion.`},
{id:'7x03',l:'P7x',t:'m',q:`What sizes does test_size=0.2 give?`,c:`data = pd.read_csv(data_url)   # wine quality
data.info()
# 6497 entries, 13 columns:
# fixed_acidity ... alcohol   float64 (11 cols)
# quality                     int64
# color                       object
data.quality.value_counts()
# 6: 2836   5: 2138   7: 1079   4: 216
# 8: 193    3: 30     9: 5

X = pd.get_dummies(data.drop(['quality'], axis=1))
y = data['quality']
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)`,o:[`5197 train / 1300 test`,`5198 / 1299`,`4872 / 1625`,`6000 / 497`],a:0,e:`20% of 6497 = 1299.4, rounded up to 1300 test, leaving 5197 train.`},
{id:'7x04',l:'P7x',t:'m',q:`What does this report suggest?`,c:`X = pd.get_dummies(data.drop(['quality'], axis=1))
y = data['quality']
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)
y_train_pred = cross_val_predict(lr_clf, X_train,
    y_train, cv=3)
print(classification_report(y_train, y_train_pred))
#      precision  recall  f1  support
# 3       0.00    0.00  0.00     24
# 4       0.00    0.00  0.00    173
# 5       0.59    0.62  0.60   1710
# 6       0.51    0.74  0.60   2269
# 7       0.47    0.05  0.09    863
# 8       0.00    0.00  0.00    154
# 9       0.00    0.00  0.00      4
# accuracy              0.54   5197
# macro avg 0.22  0.20  0.19   5197
# weighted  0.49  0.54  0.48   5197`,o:[`A great model`,`It does badly on the small (rare) quality classes`,`Leakage`,`Too much data`],a:1,e:`Macro counts every class equally, so a low macro score means the rare grades are mostly wrong.
The UndefinedMetricWarning means some classes were never predicted, so their precision is set to 0.`},
{id:'7x05',l:'P7x',t:'m',q:`Test accuracy 0.52 vs CV accuracy 0.54. What does this tell you?`,c:`X = pd.get_dummies(data.drop(['quality'], axis=1))
y = data['quality']
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)
# 3-fold CV accuracy on train: 0.54
lr_clf.fit(X_train, y_train)
y_pred = lr_clf.predict(X_test)
print(classification_report(y_test, y_pred))
# accuracy  0.52  (1300 test rows)`,o:[`The CV estimate was reliable (similar result)`,`Overfitting`,`The test set is wrong`,`Run more epochs`],a:0,e:`The scores are close, so cross-validation gave a fair estimate. Logistic regression is just not a strong model for this task.`},
{id:'7x06',l:'P7x',t:'m',q:`Which call gives one prediction per training sample, for the classification report?`,c:`X = pd.get_dummies(data.drop(['quality'], axis=1))
y = data['quality']
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)`,o:[`cross_val_score(lr_clf, X_train, y_train, cv=3)`,`cross_val_predict(lr_clf, X_train, y_train, cv=3)`,`lr_clf.score(X_train, y_train)`,`train_test_split`],a:1,e:`cross_val_predict returns y_train_pred, then classification_report(y_train, y_train_pred).`},
{id:'7x07',l:'P7x',t:'s',q:`Write the data-prep and 3-fold CV evaluation code for the wine quality task.`,c:`data = pd.read_csv(data_url)   # wine quality
data.info()
# 6497 entries, 13 columns:
# fixed_acidity ... alcohol   float64 (11 cols)
# quality                     int64
# color                       object
data.quality.value_counts()
# 6: 2836   5: 2138   7: 1079   4: 216
# 8: 193    3: 30     9: 5`,a:`X = pd.get_dummies(data.drop(['quality'], axis=1))
y = data['quality']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y)
lr_clf = LogisticRegression(solver='liblinear', random_state=42)
y_train_pred = cross_val_predict(lr_clf, X_train, y_train, cv=3)
print(classification_report(y_train, y_train_pred))`,k:[`get_dummies for color`,`drop quality from X`,`stratify=y`,`cross_val_predict cv=3`,`classification_report`]},

{id:'7xM1',l:'P7x',t:'m',q:`Wine quality: classes 3, 4, 8 and 9 got precision = recall = 0. Which are true?`,c:`y_train_pred = cross_val_predict(lr_clf, X_train,
    y_train, cv=3)
print(classification_report(y_train, y_train_pred))
#      precision  recall  f1  support
# 3       0.00    0.00  0.00     24
# 4       0.00    0.00  0.00    173
# 5       0.59    0.62  0.60   1710
# 6       0.51    0.74  0.60   2269
# 7       0.47    0.05  0.09    863
# 8       0.00    0.00  0.00    154
# 9       0.00    0.00  0.00      4
# accuracy              0.54   5197
# macro avg 0.22  0.20  0.19   5197
# weighted  0.49  0.54  0.48   5197`,o:[`The classes are very imbalanced (e.g. only 5 samples of quality 9)`,`Macro avg F1 (0.19) is far below weighted avg F1 (0.48)`,`The accuracy of about 0.54 shows this problem clearly`,`Those classes had the most samples`],a:[0,1],e:`Rare classes were never predicted, so their scores are 0.
Macro avg treats every class equally, so it exposes this; weighted avg and accuracy are propped up by the big classes.`},
{id:'7xM2',l:'P7x',t:'m',q:`Which preprocessing steps were used in P7 extra (wine)?`,c:`data = pd.read_csv(data_url)   # wine quality
data.info()
# 6497 entries, 13 columns:
# fixed_acidity ... alcohol   float64 (11 cols)
# quality                     int64
# color                       object
data.quality.value_counts()
# 6: 2836   5: 2138   7: 1079   4: 216
# 8: 193    3: 30     9: 5`,o:[`pd.get_dummies to one-hot encode color`,`stratify=y in train_test_split`,`TF-IDF on the wine columns`,`Scaling the quality target to 0–1`],a:[0,1],e:`color is the only text column, so get_dummies one-hot encodes it.
stratify=y keeps the class proportions the same in train and test because the classes are imbalanced.
TF-IDF is for text (P7 SMS), not wine data.`},
// ---------- RL ----------
{id:'R01',l:'RL',t:'m',q:`In reinforcement learning, what does the agent receive after each action?`,o:[`A label`,`A reward (and the new state)`,`A cluster`,`A p-value`],a:1,e:`The agent acts, the environment gives back a reward and the next state. The agent learns to collect the most reward.`},
{id:'R02',l:'RL',t:'m',q:`What does a Q-table store?`,o:[`The best action for every state, as a fixed answer`,`A value Q(s, a) for every state-action pair`,`Only the rewards`,`Only the states visited`],a:1,e:`Tutorial Q table: one row per state (1 to 25), one column per action (Up, Down, Left, Right).`},
{id:'R03',l:'RL',t:'m',q:`A maze has 25 states and 4 actions (up, down, left, right). What is the Q-table size?`,o:[`25 × 4`,`25 + 4`,`4 × 4`,`25 × 25`],a:0,e:`states × actions = 25 × 4 = 100 values.`},
{id:'R04',l:'RL',t:'m',q:`Tutorial Q-learning steps: after choosing action a in state s with the epsilon-greedy policy, what happens next?`,o:[`Initialise random Q values`,`Perform the action, move to the new state s' and receive reward r`,`Start a new episode`,`Delete the Q-table`],a:1,e:`Order in the tutorial: initialise random Q values → start the episode → choose action (epsilon-greedy) → perform it, move to s', get reward r → update the Q value.`},
{id:'R05',l:'RL',t:'m',q:`In the tutorial maze, what are the states?`,o:[`The white-space path squares, numbered 1 to 25`,`Up, Down, Left, Right`,`-1, 0 and 100`,`The Q values`],a:0,e:`States = the white path squares, each given a number. Actions = Up, Down, Left, Right.`},
{id:'R06',l:'RL',t:'m',q:`Which is the Q update in the tutorial?`,c:`Q[state, action] = Q[state, action] + lr * (reward + gamma * np.max(Q[new_state, :]) - Q[state, action])`,o:[`Old Q + lr × (reward + gamma × best Q of the new state − old Q)`,`Q = reward only`,`Q = lr × gamma`,`Q = best Q of the new state only`],a:0,e:`np.max(Q[new_state, :]) is the best Q value in the new state's row.`},
{id:'R07',l:'RL',t:'m',q:`Maze rewards in the tutorial: hitting the green triangle (obstacle) gives…`,o:[`-1`,`0`,`100`,`-100`],a:0,e:`Green triangle = -1. White space = 0. Red circle (goal) = 100.`},
{id:'R08',l:'RL',t:'m',q:`Maze rewards in the tutorial: reaching the red circle (goal) gives…`,o:[`100`,`0`,`-1`,`1`],a:0,e:`Red circle = 100, white space = 0, green triangle = -1.`},
{id:'R09',l:'RL',t:'m',q:`Use the tutorial update. Q[state, action] = 0, lr = 0.5, gamma = 0.9, reward = 10, np.max(Q[new_state, :]) = 20. New Q?`,o:[`14`,`10`,`28`,`9`],a:0,e:`reward + gamma × max = 10 + 0.9 × 20 = 28.
28 − 0 = 28. lr × 28 = 14. New Q = 0 + 14 = 14.`},
{id:'R10',l:'RL',t:'m',q:`In the tutorial, what does the Q-table store?`,o:[`Q values: a form of reward for moving from one state to another, used as the agent's learnt model`,`The labels for every image`,`Only the obstacles`,`The p-values`],a:0,e:`Moves toward the goal store positive values, and the Q table becomes the model the agent uses to decide.`},
{id:'R11',l:'RL',t:'m',q:`What does MDP stand for?`,o:[`Multi Data Process`,`Markov Decision Process`,`Model Driven Pipeline`,`Mean Deviation Plot`],a:1,e:`A discrete-time stochastic control process: a framework for decisions where outcomes are partly random and partly controlled by the decision maker.`},
{id:'R12',l:'RL',t:'m',q:`Tutorial: how does reinforcement learning learn, compared with supervised learning?`,o:[`RL learns from interacting with the environment; supervised learns from given examples`,`RL learns from labelled examples; supervised from the environment`,`Both use labels`,`Neither learns`],a:0,e:`From the tutorial's comparison table, "Learn" row.`},
{id:'R13',l:'RL',t:'m',q:`Tutorial: decision style of RL vs supervised learning?`,o:[`RL makes decisions sequentially; supervised decides on the input given at the beginning`,`Both decide only once`,`Supervised is sequential`,`RL never decides`],a:0,e:`In RL each decision depends on the next state's rewards. In supervised learning decisions are independent, with a label for each.`},
{id:'R14',l:'RL',t:'m',q:`Tutorial examples: which is RL and which is supervised?`,o:[`Chess game = RL; object recognition = supervised`,`Chess = supervised; object recognition = RL`,`Both RL`,`Both supervised`],a:0,e:`From the tutorial's "Example" row.`},
{id:'R15',l:'RL',t:'s',q:`List 4 differences between supervised learning and reinforcement learning.`,a:`Decision style: RL decides sequentially; supervised decides on the input given at the start.
Learn: RL learns by interacting with the environment; supervised learns from given examples.
Dependency: RL decisions depend on next-state rewards; supervised decisions are independent, with labels for each.
Example: RL = chess game; supervised = object recognition.`,k:[`Sequential vs one-shot decisions`,`Environment vs examples`,`Dependent vs independent decisions`,`Chess vs object recognition`]},

{id:'RM01',l:'RL',t:'m',q:`Which are true about reinforcement learning compared with supervised learning?`,o:[`It learns by interacting with the environment`,`Its decisions are sequential and depend on each other`,`Every decision comes with a correct label`,`A typical example is object recognition`],a:[0,1],e:`Tutorial RL Q1: RL learns by interacting with the environment; decisions are sequential and dependent (e.g. chess).
Supervised learning has labels for every decision and independent decisions (e.g. object recognition).`},
{id:'RM02',l:'RL',t:'m',q:`In the maze tutorial, which rewards are correct?`,o:[`Reaching the goal (red circle) = +100`,`Hitting an obstacle (green triangle) = −1`,`Moving to a normal white square = 0`,`Hitting an obstacle = −100`],a:[0,1,2],e:`Tutorial RL Q3: goal +100, obstacle −1, white space 0.
The Q-table learns from these rewards which move is best in each square.`},
// ---------- C1 ----------
{id:'C101',l:'C1',t:'m',q:`Predicting tomorrow's rainfall in mm is…`,o:[`Classification`,`Regression`,`Clustering`,`Reinforcement learning`],a:1,e:`The output is a number on a scale, so it is regression.`},
{id:'C102',l:'C1',t:'m',q:`Predicting whether a customer will cancel (yes or no) is…`,o:[`Regression`,`Classification`,`Clustering`,`Dimensionality reduction`],a:1,e:`The output is a category, so it is classification.`},
{id:'C103',l:'C1',t:'m',q:`Grouping customers into similar segments with no labels is…`,o:[`Supervised`,`Unsupervised (clustering)`,`Reinforcement`,`Regression`],a:1,e:`No target column. The model finds groups on its own.`},
{id:'C104',l:'C1',t:'m',q:`98% accuracy on training data but 60% on test data means…`,o:[`Underfitting`,`Overfitting`,`A perfect model`,`The test set is too big`],a:1,e:`L6: overfitting captures the noise, fits the training data too well (low bias, high variance).`},
{id:'C105',l:'C1',t:'m',q:`Low accuracy on BOTH training and test data means…`,o:[`Overfitting`,`Underfitting`,`Good generalisation`,`Perfect fit`],a:1,e:`L6: underfitting cannot capture the underlying trend (high bias, low variance).`},
{id:'C106',l:'C1',t:'m',q:`Data: 2, 4, 4, 10. What are the mean, median and mode?`,o:[`5, 4, 4`,`4, 5, 4`,`5, 4, 10`,`4, 4, 5`],a:0,e:`Mean = 20/4 = 5. Median = middle of 4 and 4 = 4. Mode = most common = 4.`},
{id:'C120',l:'C1',t:'m',q:`L3: data [1, 3, 5, 5, 5, 7, 29]. Mean = 7.86, median = 5, mode = 5. Why is the mean so different?`,o:[`The outlier 29 pulls the mean up`,`The mode is wrong`,`There are too few 5s`,`The median is wrong`],a:0,e:`One extreme value moves the mean a lot, but not the median or mode.`},
{id:'C107',l:'C1',t:'m',q:`In a right-skewed distribution, which is usually true?`,o:[`Mean > median`,`Mean < median`,`Mean = median`,`Mode > mean`],a:0,e:`L3: Mode < Median < Mean = positively (right) skewed. Mode > Median > Mean = negatively skewed.`},
{id:'C108',l:'C1',t:'m',q:`Which transform is commonly used to reduce right skew?`,o:[`Squaring`,`Log (or square root)`,`Adding 1 only`,`One-hot encoding`],a:1,e:`Log and square root squash large values, so the long right tail shrinks.`},
{id:'C109',l:'C1',t:'m',q:`What does kurtosis describe?`,o:[`How lopsided the data is`,`How heavy the tails are (how many extreme values)`,`The average`,`The number of rows`],a:1,e:`Skew is about left/right lean. Kurtosis is about the tails.`},
{id:'C110',l:'C1',t:'m',q:`A hypothesis test gives p = 0.03. With a 0.05 threshold, you…`,o:[`Reject the null hypothesis (result is significant)`,`Accept the null hypothesis`,`Cannot say anything`,`Need more columns`],a:0,e:`p < 0.05, so the result is statistically significant and you reject the null.`},
{id:'C111',l:'C1',t:'m',q:`Which is NOT a step of data cleaning?`,o:[`Remove duplicates`,`Fix wrong data types`,`Handle missing values`,`Train the model`],a:3,e:`Training comes after cleaning and preprocessing.`},
{id:'C112',l:'C1',t:'m',q:`L4: which are ways to deal with missing data?`,o:[`Drop the row/column, or impute (mean, median or other) with .fillna()`,`Only delete the whole dataset`,`Use .duplicated()`,`Use .astype()`],a:0,e:`Find missing values with .isna(). Then drop, or impute with .fillna().`},
{id:'C113',l:'C1',t:'m',q:`L4: which two feature scaling methods are named?`,o:[`Min-max scaling and Standardization`,`Log and reciprocal`,`One-hot and label encoding`,`PCA and TF-IDF`],a:0,e:`In the labs: MinMaxScaler and StandardScaler from sklearn.preprocessing.`},
{id:'C114',l:'C1',t:'m',q:`L4: a column has values "Male", "MALE" and " Male". What kind of problem is this?`,o:[`Categorical data inconsistency (fix by remapping)`,`Duplicate rows`,`Out-of-range data`,`Cross-field error`],a:0,e:`Categories outside the predefined values: drop or remap them.`},
{id:'C121',l:'C1',t:'m',q:`L4: flat sizes must be between 500 and 2500 sq ft. A row has 4000. Which is a listed solution?`,o:[`Remove it, treat as missing and impute, set min/max, or set a custom value`,`One-hot encode it`,`Scale it with StandardScaler`,`Nothing, keep it`],a:0,e:`These are the four options for out-of-range data on the L4 slide.`},
{id:'C122',l:'C1',t:'m',q:`L4: Chinese + Indian + Malay counts must equal the Total column. This check is called…`,o:[`Cross field validation`,`Stratified sampling`,`Feature engineering`,`Imputation`],a:0,e:`Checking integrity using several fields together.`},
{id:'C115',l:'C1',t:'m',q:`Colours red, green, blue with no order. Which encoding fits best?`,o:[`Label encoding 0, 1, 2`,`One-hot encoding`,`Scaling`,`Log transform`],a:1,e:`Label numbers imply an order (blue > red). One-hot makes one 0/1 column per colour.`},
{id:'C116',l:'C1',t:'m',q:`train_test_split with no test_size given uses…`,o:[`50% test`,`25% test`,`10% test`,`20% test`],a:1,e:`The default is 75% train and 25% test.`},
{id:'C117',l:'C1',t:'m',q:`What does stratify=y do in train_test_split?`,o:[`Shuffles twice`,`Keeps the class proportions the same in train and test`,`Removes outliers`,`Scales y`],a:1,e:`Useful when classes are imbalanced.`},
{id:'C118',l:'C1',t:'m',q:`What is PCA used for?`,o:[`Reducing the number of features while keeping most of the information`,`Filling missing values`,`Encoding categories`,`Splitting data`],a:0,e:`L4: dimensionality reduction. PCA features are hard to interpret, so it is usually done at the end of preprocessing.`},
{id:'C119',l:'C1',t:'m',q:`What is a Pipeline in scikit-learn good for?`,o:[`Chaining preprocessing and the model so each step is applied in order, safely`,`Plotting`,`Reading CSV files`,`Removing duplicates only`],a:0,e:`P5 lab: Pipeline runs data transformation steps in the right order, e.g. SimpleImputer(strategy="median") then StandardScaler.`},

{id:'C1M1',l:'C1',t:'m',q:`Which of these are supervised learning?`,o:[`Predicting an HDB flat's price`,`Classifying SMS as spam or not spam`,`Grouping customers with no labels (clustering)`,`A robot learning a maze from rewards`],a:[0,1],e:`Supervised = learn from examples with answers. Price → regression, spam → classification.
Clustering has no answers (unsupervised); the maze robot learns by trial and error (reinforcement).`},
{id:'C1M2',l:'C1',t:'m',q:`Which of these cause data leakage?`,o:[`scaler.fit(X) on ALL the data before splitting`,`Calling fit_transform on X_test`,`Fit on X_train, then transform X_test`,`Setting random_state=42`],a:[0,1],e:`Leakage = test data influences training, so the test score looks better than reality.
Rule: fit on train only, then transform both.
Example: scaler.fit(X_train); X_test = scaler.transform(X_test)`},
// ---------- C2 ----------
{id:'C201',l:'C2',t:'m',q:`Errors are 2, −2 and 4. What is the MSE?`,o:[`8`,`4`,`2.83`,`0`],a:0,e:`Squares: 4, 4, 16. Mean = 24/3 = 8. (RMSE = √8 ≈ 2.83.)`},
{id:'C202',l:'C2',t:'m',q:`L6: how are MSE and RMSE defined?`,o:[`MSE = SSE / n, RMSE = √MSE`,`MSE = √SSE, RMSE = SSE / n`,`MSE = SSE × n`,`They are the same`],a:0,e:`SSE = sum of squared errors. MSE = average of SSE. RMSE = root of MSE.`},
{id:'C223',l:'C2',t:'m',q:`L6: why does OLS square the errors?`,o:[`So negative errors do not cancel out positive errors`,`To make the model faster`,`To remove outliers`,`To get R²`],a:0,e:`OLS finds the parameters that minimise the sum of squared errors.`},
{id:'C224',l:'C2',t:'m',q:`L6: what should a linear regression's predictors NOT have?`,o:[`Perfect multicollinearity (predictors highly correlated)`,`Numbers`,`More than one column`,`A target`],a:0,e:`Linear regression is sensitive to outliers and multicollinearity.`},
{id:'C203',l:'C2',t:'m',q:`R² = 0.85 means…`,o:[`85% of predictions are exactly right`,`The model explains about 85% of the variation in the target`,`The error is 85%`,`The model is overfit`],a:1,e:`R² is the share of variance explained.`},
{id:'C204',l:'C2',t:'m',q:`Why use adjusted R²?`,o:[`It penalises adding useless features`,`It is always bigger`,`It is for classification`,`It ignores sample size`],a:0,e:`Plain R² never goes down when you add features. Adjusted R² can.`},
{id:'C205',l:'C2',t:'m',q:`Polynomial regression (x, x², x³) is still called linear regression because…`,o:[`It is linear in the coefficients β`,`The graph is a straight line`,`It uses one feature`,`It has no error`],a:0,e:`The model is a sum of β × feature, so it is linear in the betas even if the curve bends.`},
{id:'C206',l:'C2',t:'m',q:`Which regularisation can shrink some coefficients exactly to zero?`,o:[`Ridge (L2)`,`Lasso (L1)`,`Neither`,`Both always`],a:1,e:`P6 lab: with Lasso, the lab counts "Number of features used" = np.sum(lasso.coef_ != 0), because some coefficients become 0.`},
{id:'C207',l:'C2',t:'m',q:`A good residual plot looks like…`,o:[`A clear curve`,`A funnel shape`,`Random scatter around zero`,`A straight upward line`],a:2,e:`L6: residuals should be symmetric, clustered near the x-axis and random with no clear pattern.`},
{id:'C208',l:'C2',t:'m',q:`What does the sigmoid function output?`,o:[`Any real number`,`A value between 0 and 1`,`Only 0 or 1`,`A value between −1 and 1`],a:1,e:`σ(t) = 1 / (1 + e⁻ᵗ). The value is read as a probability.`},
{id:'C209',l:'C2',t:'m',q:`By default, logistic regression predicts class 1 when the probability is…`,o:[`Above 0.5`,`Above 0.9`,`Above 0.1`,`Exactly 1`],a:0,e:`P7 lab: for binary classification, 0.5 is used for predict_proba (and 0 for the decision function).`},
{id:'C210',l:'C2',t:'m',q:`TP = 40, FP = 10, FN = 20, TN = 30. What is the precision?`,o:[`0.80`,`0.67`,`0.70`,`0.75`],a:0,e:`Precision = TP / (TP + FP) = 40 / 50 = 0.80.`},
{id:'C211',l:'C2',t:'m',q:`TP = 40, FP = 10, FN = 20, TN = 30. What is the recall?`,o:[`0.80`,`0.67`,`0.70`,`0.75`],a:1,e:`Recall = TP / (TP + FN) = 40 / 60 ≈ 0.67.`},
{id:'C212',l:'C2',t:'m',q:`TP = 40, FP = 10, FN = 20, TN = 30. What is the accuracy?`,o:[`0.80`,`0.67`,`0.70`,`0.75`],a:2,e:`(TP + TN) / total = (40 + 30) / 100 = 0.70.`},
{id:'C213',l:'C2',t:'m',q:`Specificity is…`,o:[`TP / (TP + FN)`,`TN / (TN + FP)`,`TP / (TP + FP)`,`FP / (FP + TN)`],a:1,e:`It is the recall of the negative class. FP / (FP + TN) is the false positive rate.`},
{id:'C214',l:'C2',t:'m',q:`You raise the classification threshold from 0.5 to 0.8. Usually…`,o:[`Precision goes up, recall goes down`,`Recall goes up, precision goes down`,`Both go up`,`Nothing changes`],a:0,e:`The model says positive less often: fewer false positives, more missed positives.`},
{id:'C215',l:'C2',t:'m',q:`L7: 1% of patients have leukemia. A model always predicts "healthy". What is its accuracy, and what is the lesson?`,o:[`99%, so accuracy alone is misleading on imbalanced data`,`1%, so the model is useless`,`50%, random`,`100%, a perfect model`],a:0,e:`It never finds a sick patient (recall 0) but still scores 99% accuracy. Use the confusion matrix, recall, precision.`},
{id:'C216',l:'C2',t:'m',q:`An ROC curve with AUC = 0.5 means the model is…`,o:[`Perfect`,`No better than random guessing`,`Always wrong`,`Overfit`],a:1,e:`P7 lab: the dashed diagonal is the ROC curve of a purely random classifier (AUC 0.5). A good classifier stays far from it, toward the top-left.`},
{id:'C217',l:'C2',t:'m',q:`One-vs-Rest with 5 classes trains how many binary classifiers?`,o:[`5`,`10`,`4`,`1`],a:0,e:`One per class: that class against all the others. (One-vs-One would train 5×4/2 = 10.)`},
{id:'C218',l:'C2',t:'m',q:`Macro average vs weighted average in a classification report:`,o:[`Macro counts every class equally; weighted counts by class size`,`Both are identical`,`Weighted counts every class equally`,`Macro is only for regression`],a:0,e:`Rare classes pull macro scores down. Weighted follows the big classes.`},
{id:'C219',l:'C2',t:'m',q:`cross_val_score vs cross_val_predict:`,o:[`score returns one score per fold; predict returns a prediction for every sample`,`They are the same`,`predict returns scores only`,`score returns predictions`],a:0,e:`Use cross_val_predict when you want a confusion matrix or classification report.`},
{id:'C220',l:'C2',t:'m',q:`Logistic regression uses which loss function?`,o:[`Cross-entropy (log loss)`,`MSE`,`R²`,`Hinge`],a:0,e:`L7: binary cross-entropy loss. The model learns the best parameters by minimising it.`},
{id:'C221',l:'C2',t:'s',q:`Explain overfitting and give two ways to reduce it.`,a:`Overfitting: the model fits the training data (including noise) too closely, so training accuracy is high but test accuracy is low.
Fixes from the lectures: split into train and test sets (L4), use cross-validation (L6), apply regularisation like Ridge or Lasso (L6).`,k:[`Model captures the noise, fits training data too closely`,`Train/test split`,`Cross-validation`,`Regularisation`]},
{id:'C222',l:'C2',t:'s',q:`L6: explain R² and why adjusted R² is needed.`,a:`R² = the proportion of variance in the target explained by the model, from 0 to 1.
R² never decreases when you add features, even useless ones. Adjusted R² = 1 − (1 − R²)(n − 1)/(n − k − 1) goes down for useless features, up for useful ones, and is always ≤ R².`,k:[`Variance explained, 0 to 1`,`R² never decreases with more features`,`Adjusted R² penalises useless features`]},
{id:'C2M1',l:'C2',t:'m',q:`Which are true about R² and adjusted R² (L6)?`,o:[`R² never goes down when you add features`,`Adjusted R² goes down when you add a useless feature`,`Adjusted R² is always ≥ R²`,`R² = 0 means a perfect model`],a:[0,1],e:`R² can only stay the same or rise, even with junk features. Adjusted R² punishes useless features and is always ≤ R².
R² = 1 is perfect; 0 means the model explains nothing.`},
{id:'C2M2',l:'C2',t:'m',q:`A problem has 4 classes. Which counts are right (L7)?`,o:[`One-vs-Rest needs 4 classifiers`,`One-vs-One needs 6 classifiers`,`One-vs-One needs 4 classifiers`,`One-vs-Rest needs 6 classifiers`],a:[0,1],e:`OvR = one classifier per class → N = 4.
OvO = one per pair → N(N−1)/2 = 4×3/2 = 6.`},
];

B.push(
  {id:'test2-p1-map',l:'P1a',t:'s',q:`What list does the final line return, and what do map() and list() each do here?`,c:`times2_fun = lambda x: x*2
ns = [1, 2, 3, 4]
list(map(lambda x: x*2, ns))`,a:`The result is [2, 4, 6, 8]. map() applies the lambda to each number in ns, doubling each one in order. list() collects the results from the map iterator into a list.`,k:[`[2, 4, 6, 8]`,`map() doubles each item separately`,`list() collects the results`]},
  {id:'test2-p5-pipeline',l:'P5',t:'s',q:`After this pipeline is fitted on the training data, how does it handle a missing numeric value? Explain what each step does, in order.`,c:`num_pipeline = Pipeline([
    ('imputer', SimpleImputer(strategy="median")),
    ('std_scaler', StandardScaler()),
])`,a:`The imputer fills the missing value with that column's median from the training data. The scaler then centres and scales each column using the training mean and standard deviation learned after filling the missing values.`,k:[`Imputation comes first`,`Fill with the training column's median`,`Scale using the mean and standard deviation learned from the imputed training data`]}
);

