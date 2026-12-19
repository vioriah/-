// A companion construction for each row. Symbolic rules have explicit examples.
window.TablePlots=(()=>{
 const pairs=rows=>rows.split(' ').map(row=>row.split('~').map(x=>'y='+x));
 const elem=pairs('c~0 x~1 x^n~n*x^(n-1) sqrt(x)~1/(2sqrt(x)) 1/x~-1/x^2 exp(x)~exp(x) c^x~c^x*ln(c) ln(abs(x))~1/x ln(x)/ln(c)~1/(x*ln(c));x>0');
 const trig=pairs('sin(x)~cos(x) cos(x)~-sin(x) tan(x)~1/cos(x)^2 cot(x)~-1/sin(x)^2 asin(x)~1/sqrt(1-x^2) acos(x)~-1/sqrt(1-x^2) atan(x)~1/(1+x^2) arccot(x)~-1/(1+x^2) sinh(x)~cosh(x) cosh(x)~sinh(x) tanh(x)~1/cosh(x)^2 coth(x)~-1/sinh(x)^2');
 const rules=pairs('c*x^2~2c*x x^2+sin(x)~2x+cos(x) x^2*sin(x)~2x*sin(x)+x^2*cos(x) x/(1+x^2)~(1-x^2)/(1+x^2)^2 sin(x^2)~2x*cos(x^2) x^x;x>0~x^x*(1+ln(x));x>0');
 const disk='x^2+y^2<=R^2',sphere='x^2+y^2+z^2=R^2',ball='x^2+y^2+z^2<=R^2',circle='(R*cos(t),R*sin(t))',helix='(cos(t),sin(t),t/3)',cap=sphere+';z>=0',patch='z=(x^2+y^2)/2;'+disk,swirl='F=(-y,x)',radial='F=(x,y,z)',cyl=';-3<=z<=3';
 const ops=[['F=(2x,2y)',circle],['z=x^2+y^2','(1,1,2)','(1+t,1,2+2t);t<=1'],[radial],[swirl],['z=(x^2+y^2)/2','z=2']];
 const changes=[pairs('x^2~2x')[0],['z=x^2+y^2','z=2x-1'],[sphere,radial],[helix],['F=(2x,2y)',circle],pairs('x^3~6x')[0]];
 const elements=[[helix],['y=sin(x)'],['0<=x<=a;0<=y<=b'],[disk+';x>=0;y>=0'],['0<=x+y<=2;0<=x-y<=2'],[cap],[patch],[patch,'F=(-x,-y,1);-0.1<=z<=0.1'],['0<=x<=a;0<=y<=b;0<=z<=c'],[disk+';0<=z<=h'],[ball+';x>=0;y>=0;z>=0']];
 const integrals=[
  pairs('1~x x^n~x^(n+1)/(n+1) 1/x~ln(abs(x)) exp(x)~exp(x) c^x~c^x/ln(c) ln(x)~x*ln(x)-x'),
  pairs('sin(x)~-cos(x) cos(x)~sin(x) 1/cos(x)^2~tan(x) 1/sin(x)^2~-cot(x) tan(x)~-ln(abs(cos(x))) cot(x)~ln(abs(sin(x))) sin(x)^2~x/2-sin(2x)/4 cos(x)^2~x/2+sin(2x)/4'),
  pairs('1/(a^2+x^2)~atan(x/a)/a 1/sqrt(a^2-x^2)~asin(x/a) 1/(x^2-a^2)~ln(abs((x-a)/(x+a)))/(2a) 1/sqrt(x^2+a^2)~ln(abs(x+sqrt(x^2+a^2)))'),
  [['0<=x<=2;0<=y<=x^2','y=x^3/3'],...pairs('x*cos(x)~x*sin(x)+cos(x) 2x*cos(x^2)~sin(x^2)')],
  [[disk],[ball],['0<=z<=h;'+disk],[helix],['(t,t^2);t<=1',swirl],[circle,swirl],[cap],[sphere,radial]],
  [[disk,circle,swirl],[cap,circle,'F=(-y,x,0)'],[sphere,radial]]
 ];
 const e='x^2/a^2+y^2/b^2',h='x^2/a^2-y^2/b^2',z='z^2/c^2';
 const surfaces=[
  [['a*x+b*y+c*z+d=0'],[sphere],[e+'+'+z+'=1']],
  [['x^2+y^2=R^2'+cyl],[e+'=1'+cyl],['y^2=2p*x'+cyl],[h+'=1'+cyl],[e+'='+z]],
  [[e+'=2z'],[h+'=2z'],[e+'-'+z+'=1'],[z+'-('+e+')=1']],
  [['z=sin(x)*cos(y)'],[sphere],['(R*cos(u)*sin(v),R*sin(u)*sin(v),R*cos(v))'],[sphere,'z=R','(0,0,R)']]
 ];
 const grids=[[elem,trig,rules,ops],[changes,rules.slice(0,5),elements,elem,trig],integrals,surfaces];
 return key=>{
  const [i,j,k]=key.split(':').map(Number);
  const example=i===0&&j>=2||i===1&&j<3||i===2&&(j>=3||j===2&&k===3)||i===3&&j===3;
  let note=HandbookTables[i][j].rows[k][0].replace(/^@/,'');
  if(i===0&&j<3)note='Функция и её производная';
  if(i===1&&(j===1||j>=3))note='Функция и коэффициент при dx';
  if(i===2&&j<3)note='Подынтегральная функция и первообразная при C = 0';
  if(i===1&&j===0)note=['Функция и коэффициент при dx','Поверхность и касательная плоскость','Сфера и нормали','Винтовая линия','Линия уровня и градиент','Функция и вторая производная'][k];
  if(i===2&&j===2&&k===3)note+=' · знак плюс';
  return {expressions:grids[i][j][k],label:(example?'Пример · ':'')+note}
 }
})();
