self.window=self;
importScripts('math-engine.js','plane-sections.js','solid-sections.js','quadrature.js','companion.js','field-solve.js?v=9','open-flux.js?v=9','explain.js','iterated.js','bank-calc.js?v=9');
onmessage=e=>{try{postMessage({data:BankCalc.solve(e.data)})}catch(err){postMessage({error:err.message})}};
