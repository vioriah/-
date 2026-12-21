self.window=self;
importScripts('math-engine.js','plane-sections.js','solid-sections.js','quadrature.js','companion.js','field-solve.js','explain.js','iterated.js','bank-calc.js');
onmessage=e=>{try{postMessage({data:BankCalc.solve(e.data)})}catch(err){postMessage({error:err.message})}};
