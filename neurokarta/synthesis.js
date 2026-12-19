// The original sheet remains intact. Three labelled routes converge to its right.
(()=>{
 const A=window.ATLAS;
 A.width=5630;
 A.nodes.push({id:'fieldIntegral',t:'Интеграл от векторного поля',x:5270,y:1952.1,w:550,h:386,c:'#1B4359',kind:'summary',sz:27,sub:null});
 const wire=(from,path,lines,x,y,w)=>A.edges.push({a:from,b:'fieldIntegral',c:A.nodes.find(n=>n.id===from).c,txt:lines,z:21,x,y,w,h:lines.length*25+6,weight:4,path});
 wire('green','M4617 1457.875 H5164 Q5200 1457.875 5200 1494 V1753',['Циркуляция по границе','плоской области'],4912,1457.875,282);
 wire('stokes','M4617 1952.1 H4989',['Циркуляция по краю','и поток ротора'],4803,1952.1,245);
 wire('gauss','M4617 2415.85 H5164 Q5200 2415.85 5200 2379 V2151',['Поток через замкнутую','поверхность'],4912,2415.85,294);
})();
