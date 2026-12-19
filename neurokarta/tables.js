/* Each row holds two TeX cells, or a Russian label prefixed with @ and a TeX cell. */
window.HandbookTables=(()=>{
const rows=source=>source.trim().split('\n').map(line=>line.trim().split('|'));
const section=(heading,columns,body,foot='')=>({heading,columns,rows:rows(body),foot});
const basic=rows(String.raw`
C|0
x|1
x^\alpha|\alpha x^{\alpha-1}
\sqrt{x}|\dfrac{1}{2\sqrt{x}}
\dfrac{1}{x}|-\dfrac{1}{x^2}
e^x|e^x
a^x|a^x\ln a
\ln\lvert x\rvert|\dfrac{1}{x}
\log_a x|\dfrac{1}{x\ln a}
`);
const trig=rows(String.raw`
\sin x|\cos x
\cos x|-\sin x
\tan x|\dfrac{1}{\cos^2 x}
\cot x|-\dfrac{1}{\sin^2 x}
\arcsin x|\dfrac{1}{\sqrt{1-x^2}}
\arccos x|-\dfrac{1}{\sqrt{1-x^2}}
\arctan x|\dfrac{1}{1+x^2}
\operatorname{arccot}x|-\dfrac{1}{1+x^2}
\sinh x|\cosh x
\cosh x|\sinh x
\tanh x|\dfrac{1}{\cosh^2 x}
\coth x|-\dfrac{1}{\sinh^2 x}
`);
const cols=['Функция','Производная'];
const dc=['Функция','Дифференциал'];
const ordinary=(heading,source,d=false)=>({
 heading,columns:d?dc:cols,
 rows:source.map(([f,g])=>[f,d&&g!=='0'?(g==='1'?'':g)+'\\,dx':g]),
 foot:source===basic?'C и α постоянны. Для показательной функции a > 0, для логарифма также a ≠ 1. Формулы действуют там, где функция дифференцируема.':''
});
const derivatives=[
 ordinary('Степени, экспоненты и логарифмы',basic),
 ordinary('Тригонометрические и гиперболические функции',trig),
 section('Правила дифференцирования',cols,String.raw`
cu|cu'
u\pm v|u'\pm v'
uv|u'v+uv'
\dfrac{u}{v}|\dfrac{u'v-uv'}{v^2}
f\big(u(x)\big)|f'(u)\,u'
u^v|u^v\left(v'\ln u+v\dfrac{u'}{u}\right)
`,'u и v зависят от x. В частном v ≠ 0, в последней строке u > 0.'),
 section('Функции нескольких переменных',['Оператор','Формула'],String.raw`
@Градиент|\nabla U=(U_x,U_y,U_z)
@По направлению|\partial_{\mathbf e} U=\nabla U\cdot\mathbf e
@Дивергенция|\operatorname{div}\mathbf F=P_x+Q_y+R_z
@Ротор|\begin{pmatrix}R_y-Q_z\\ P_z-R_x\\ Q_x-P_y\end{pmatrix}
@Лапласиан|\Delta U=U_{xx}+U_{yy}+U_{zz}
`,'Вектор e единичный. Поле F имеет компоненты P, Q, R. Нижний индекс обозначает частную производную.')
];
const differentials=[
 section('Полный дифференциал',dc,String.raw`
y=f(x)|dy=f'(x)\,dx
z=f(x,y)|dz=f_x\,dx+f_y\,dy
U(x,y,z)|U_x\,dx+U_y\,dy+U_z\,dz
\mathbf r=(x,y,z)|d\mathbf r=(dx,dy,dz)
U(\mathbf r)|dU=\nabla U\cdot d\mathbf r
@Второй дифференциал|\begin{aligned} d^2 f&=f_{xx}\,dx^2\\&{}+2f_{xy}\,dx\,dy\\&{}+f_{yy}\,dy^2\end{aligned}
`,'Для второго дифференциала x и y независимы, а вторые производные непрерывны.'),
 section('Правила',dc,String.raw`
cu|c\,du
u\pm v|du\pm dv
uv|v\,du+u\,dv
\dfrac{u}{v}|\dfrac{v\,du-u\,dv}{v^2}
f(u)|f'(u)\,du
`,'c постоянно. Для частного v ≠ 0.'),
 section('Элементы длины, площади и объёма',['Объект','Элемент'],String.raw`
@Кривая|dl=\lVert\mathbf r'(t)\rVert\,dt
@График y(x)|dl=\sqrt{1+(y')^2}\,dx
@Плоскость|dA=dx\,dy
@Полярные координаты|dA=r\,dr\,d\varphi
@Замена на плоскости|dA=\left\lvert\dfrac{\partial(x,y)}{\partial(u,v)}\right\rvert du\,dv
@Поверхность|dS=\lVert\mathbf r_u\times\mathbf r_v\rVert\,du\,dv
@График z(x,y)|dS=\sqrt{1+z_x^2+z_y^2}\,dx\,dy
@Вектор площади|d\mathbf S=\mathbf n\,dS
@Пространство|dV=dx\,dy\,dz
@Цилиндрические координаты|dV=r\,dr\,d\varphi\,dz
@Сферические координаты|dV=r^2\sin\theta\,dr\,d\theta\,d\varphi
`,'n — единичная нормаль. Угол θ отсчитывается от положительной полуоси z.'),
 ordinary('Степени, экспоненты и логарифмы',basic,true),
 ordinary('Тригонометрические и гиперболические функции',trig,true)
];
const ic=['Интеграл','Первообразная'];
const integrals=[
 section('Степени, экспоненты и логарифмы',ic,String.raw`
\int dx|x+C
\int x^\alpha\,dx|\dfrac{x^{\alpha+1}}{\alpha+1}+C
\int\dfrac{dx}{x}|\ln\lvert x\rvert+C
\int e^x\,dx|e^x+C
\int a^x\,dx|\dfrac{a^x}{\ln a}+C
\int\ln x\,dx|x\ln x-x+C
`,'Для степени α ≠ −1. Для показательной функции a > 0 и a ≠ 1. C — произвольная постоянная.'),
 section('Тригонометрические функции',ic,String.raw`
\int\sin x\,dx|-\cos x+C
\int\cos x\,dx|\sin x+C
\int\dfrac{dx}{\cos^2 x}|\tan x+C
\int\dfrac{dx}{\sin^2 x}|-\cot x+C
\int\tan x\,dx|-\ln\lvert\cos x\rvert+C
\int\cot x\,dx|\ln\lvert\sin x\rvert+C
\int\sin^2 x\,dx|\dfrac{x}{2}-\dfrac{\sin 2x}{4}+C
\int\cos^2 x\,dx|\dfrac{x}{2}+\dfrac{\sin 2x}{4}+C
`),
 section('Квадратные выражения',ic,String.raw`
\int\dfrac{dx}{a^2+x^2}|\dfrac1a\arctan\dfrac xa+C
\int\dfrac{dx}{\sqrt{a^2-x^2}}|\arcsin\dfrac xa+C
\int\dfrac{dx}{x^2-a^2}|\dfrac1{2a}\ln\left\lvert\dfrac{x-a}{x+a}\right\rvert+C
\int\dfrac{dx}{\sqrt{x^2\pm a^2}}|\ln\left\lvert x+\sqrt{x^2\pm a^2}\right\rvert+C
`,'Здесь a > 0. Формулы применимы на каждом интервале, где определена подынтегральная функция.'),
 section('Способы вычисления',['Метод','Формула'],String.raw`
@Ньютон — Лейбниц|\int_a^b f(x)\,dx=F(b)-F(a)
@По частям|\int u\,dv=uv-\int v\,du
@Замена переменной|\begin{aligned}&\int f(g(x))\,g'(x)\,dx\\&=\int f(t)\,dt\end{aligned}
`,'F′ = f. Для замены переменной t = g(x).'),
 section('Кратные и криволинейные интегралы',['Объект','Запись'],String.raw`
@Площадь области|\iint_D 1\,dA
@Объём тела|\iiint_V 1\,dV
@Масса тела|\iiint_V\rho\,dV
@Криволинейный I рода|\int_L f\,dl
@Работа поля|\int_L\mathbf F\cdot d\mathbf r
@Циркуляция|\oint_L\mathbf F\cdot d\mathbf r
@Поверхностный I рода|\iint_S f\,dS
@Поток через поверхность|\iint_S\mathbf F\cdot\mathbf n\,dS
`),
 section('Три теоремы',['Формула','Равенство'],String.raw`
@Грина|\begin{aligned}&\oint_{\partial D}(P\,dx+Q\,dy)\\&=\iint_D(Q_x-P_y)\,dA\end{aligned}
@Стокса|\begin{aligned}&\oint_{\partial S}\mathbf F\cdot d\mathbf r\\&=\iint_S(\nabla\times\mathbf F)\cdot\mathbf n\,dS\end{aligned}
@Гаусса — Остроградского|\begin{aligned}&\iint_{\partial V}\mathbf F\cdot\mathbf n\,dS\\&=\iiint_V\operatorname{div}\mathbf F\,dV\end{aligned}
`,'Поле гладкое, границы кусочно-гладкие. В формуле Грина область при обходе остаётся слева. У Стокса обход согласован с нормалью по правилу правой руки. У Гаусса нормаль внешняя.')
];
const sc=['Поверхность','Уравнение'];
const surfaces=[
 section('Плоскость и замкнутые поверхности',sc,String.raw`
@Плоскость|Ax+By+Cz+D=0|plane
@Сфера|x^2+y^2+z^2=R^2|sphere
@Эллипсоид|\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}+\dfrac{z^2}{c^2}=1|ellipsoid
`,'Нормаль плоскости (A, B, C) ненулевая. Радиус R и параметры a, b, c положительны. Для центра (x₀, y₀, z₀) замените x, y, z на x − x₀, y − y₀, z − z₀.'),
 section('Цилиндры и конус',sc,String.raw`
@Круговой цилиндр|x^2+y^2=R^2|cylinder
@Эллиптический цилиндр|\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}=1|ecylinder
@Параболический цилиндр|y^2=2px|pcylinder
@Гиперболический цилиндр|\dfrac{x^2}{a^2}-\dfrac{y^2}{b^2}=1|hcylinder
@Эллиптический конус|\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}=\dfrac{z^2}{c^2}|cone
`,'У этих цилиндров образующие параллельны оси z. Уравнение конуса задаёт обе его половины.'),
 section('Параболоиды и гиперболоиды',sc,String.raw`
@Эллиптический параболоид|\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}=2z|cup
@Гиперболический параболоид|\dfrac{x^2}{a^2}-\dfrac{y^2}{b^2}=2z|saddle
@Однополостный гиперболоид|\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}-\dfrac{z^2}{c^2}=1|neck
@Двуполостный гиперболоид|\dfrac{z^2}{c^2}-\dfrac{x^2}{a^2}-\dfrac{y^2}{b^2}=1|two
`),
 section('Способы задания',['Вид','Запись'],String.raw`
@Явный|z=f(x,y)
@Неявный|G(x,y,z)=0
@Параметрический|\mathbf r=\mathbf r(u,v)
@Касательная плоскость|\nabla G(M_0)\cdot(\mathbf r-\mathbf r_0)=0
`,'Для касательной плоскости в точке M₀ градиент G в этой точке должен быть ненулевым.')
];
return [derivatives,differentials,integrals,surfaces];
})();
