(() => {
'use strict'
// Reuse the two-pane map reading layout. Keep attempts independent by route and round.
const sessions = new Map()
const stages = ['Задача', 'Новый случай', 'Самопроверка']
// Map each concept to its form in this particular experiment.
const expressions = {
  'Вагон':['s=s(t)','\\Delta t\\to0','v(t)=s^\\prime(t)','s(t)=\\int_0^t v(u)\\,du','\\bar v=\\Delta s/\\Delta t','v(c)=\\bar v'],
  'Рамка':['S=ab','dS=b\\,da+a\\,db','h^2=o(h)','0\\le a\\le 10','S^\\prime(a)=0','\\Delta S=b\\,\\Delta a+a\\,\\Delta b+\\Delta a\\,\\Delta b'],
  'Датчик':['F(x,y)=2x-3y','\\|h\\|_\\infty=\\max |h_i|','|\\Delta F|\\le5\\|h\\|_\\infty','dF=2\\,dx-3\\,dy','\\dot F=2\\dot x-3\\dot y','\\Delta F\\to0\\ (h\\to0)'],
  'Заряд':['T\\to\\infty','S_n=\\sum_{k=1}^n q_k','Q=\\lim S_n','A^\\prime(t)=I(t)','\\lim_{T\\to\\infty}\\int_1^T I(t)\\,dt','0\\le q_{k+1}\\le q_k/2'],
  'Волна':['f(x+2\\pi)=f(x)','\\int_0^{2\\pi} f(x)\\sin x\\,dx','K(x)=2\\cos x','\\sin x\\perp\\sin 2x','f=\\sum b_n\\sin nx','u(x,t)=\\sum b_n(t)\\sin nx'],
  'Лист':['\\Delta m\\approx\\rho\\,\\Delta S','0\\le y\\le 4-x','\\int\\!\\big(\\int\\rho\\,dy\\big)dx','dx\\,dy=r\\,dr\\,d\\varphi','u=r^2,\\ du=2r\\,dr','m=\\iint_D\\rho\\,dS'],
  'Склон':['z=3x/4','dS=\\sqrt{1+z_x^2}\\,dx\\,dy','S=\\iint_D dS','z=t','V=\\int A(t)\\,dt','\\int_D g\\,d\\mu'],
  'Контур':['F=(-y,x)','dr=(x^\\prime,y^\\prime)\\,dt','F\\cdot dr=-y\\,dx+x\\,dy','Q_x-P_y=2','\\int_{\\partial S}\\omega=\\int_S d\\omega','W=\\int_\\gamma F\\cdot dr']
}
const button = (attr, label, extra='') => '<button type="button" '+attr+' '+extra+'>'+label+'</button>'
const open = flag => flag ? ' open' : ''
let watch
function parseAnswer(value) {
  const parts = value.trim().replace(/−/g,'-').replace(/,/g,'.').split('/').map(v=>v.trim())
  if(parts.length > 2 || parts.some(v=>!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(v))) return NaN
  return Number(parts[0]) / (parts.length === 2 ? Number(parts[1]) : 1)
}
window.AnalysisRoutePanel = function(host, idx, {title,formula,inline,showPath}) {
  watch?.disconnect()
  const route = window.AnalysisRoutes[idx]
  if(!sessions.has(idx)) sessions.set(idx, {round:0, attempts:[{},{},{built:[]}]})
  const session = sessions.get(idx)
  const paths = route.lanes.map(lane=>[route.top, ...lane, route.end])
  const terms = [route.top, ...route.lanes.flat(), route.end]
  const expression = key => expressions[route.name]?.[terms.indexOf(key)] || formula(key)
  const lane = key => route.lanes.findIndex(branch=>branch.includes(key))
  const name = key => inline(title(key))
  const link = key => '<a href="#work/'+key+'">'+name(key)+' ↗</a>'
  const wrap = document.createElement('div')
  wrap.className = 'analysis-routes'
  host.replaceChildren(wrap)
  const $ = selector => wrap.querySelector(selector)
  const $$ = selector => wrap.querySelectorAll(selector)
  let round, state, check, task

  function fit() {
    if(!wrap.clientWidth) return
    for(const box of $$('.ar-math')) {
      const math = box.querySelector('.katex')
      if(!math) continue
      box.hidden=false
      math.style.fontSize='1em'
      const scale = Math.min(1,(box.clientWidth-3)/Math.max(1,math.scrollWidth))
      // On small displays retain a legible title, with the complete formula under the graph.
      if(scale<.78) box.hidden=true
      else math.style.fontSize=scale+'em'
    }
  }
  function node(key) {
    const tex = expression(key)
    return button('data-ar-node="'+key+'"', '<span>'+name(key)+'</span>'+
      (tex?'<span class="ar-math">'+inline('$'+tex+'$')+'</span>':''),
      'class="ar-node" data-branch="'+lane(key)+'" aria-pressed="false"')
  }
  function edge(i,j) {
    return '<div class="ar-edge ar-edge-'+j+'" data-branch="'+i+'"><i aria-hidden="true"></i><span>'+inline(route.labels[i*3+j])+'</span></div>'
  }
  function network() {
    return '<div class="ar-net">'+node(route.top)+edge(0,0)+edge(1,0)+
      node(paths[0][1])+node(paths[1][1])+edge(0,1)+edge(1,1)+
      node(paths[0][2])+node(paths[1][2])+edge(0,2)+edge(1,2)+node(route.end)+'</div>'
  }
  function solvedSteps(r) {
    return '<ol>'+r.steps.map(txt=>'<li>'+inline(txt)+'</li>').join('')+'</ol>'
  }
  function answerPanel() {
    if(check) return '<label>Ваше объяснение<textarea rows="3" maxlength="1800" placeholder="Какой шаг меняется во втором случае?"></textarea></label>'+
      '<small>Запись сохраняется до перезагрузки страницы.</small>'
    return '<form autocomplete="off"><label>Ответ <input maxlength="50" placeholder="Число или дробь" spellcheck="false"></label>'+
      '<button type="submit" class="ar-btn ar-primary">Проверить</button></form>'+
      '<p role="status" class="ar-message"></p>'+
      '<details data-ar-hint'+open(state.hint)+'><summary>Подсказка</summary><p>'+inline(task.hint)+'</p></details>'
  }
  function report() {
    const el = $('.ar-message')
    el.classList.toggle('ar-success', !!state.ok)
    el.innerHTML=inline(state.message||'')
    $('[data-ar-next]').classList.toggle('ar-primary', !!state.ok)
  }
  function resetFeedback() {
    if(check) return
    state.message=''
    state.ok=false
    report()
  }
  function select() {
    const branch=state.lane
    for(const el of $$('[data-branch]')) {
      el.classList.toggle('ar-taken', branch!=null && +el.dataset.branch===branch)
      el.classList.toggle('ar-second', branch!=null && +el.dataset.branch>=0 && +el.dataset.branch!==branch)
    }
    for(const el of $$('[data-ar-node]')) el.setAttribute('aria-pressed',el.dataset.arNode===state.node)
    const selected=state.node
    $('[data-ar-show]').disabled=branch==null
    $('[data-ar-show]').title=branch!=null?'Подсветить путь на общей карте':check?'Сначала соберите цепочку':'Выберите понятие на одной из ветвей'
    const info=$('.ar-info')
    if(!info) return
    if(!selected) {
      info.textContent='Нажмите на понятие в одной из двух ветвей. По стрелкам проследите путь от условия к результату.'
      return
    }
    const tex=expression(selected)
    info.innerHTML='Лекция '+selected.replace('/','.')+' · '+link(selected)+
      (tex?'<div class="ar-full-math">'+inline('$'+tex+'$')+'</div>':'')
  }
  function verify() {
    const value=parseAnswer(state.input||'')
    state.ok=false
    if(state.lane==null) state.message='Сначала выберите понятие на левой или правой ветви.'
    else if(state.lane!==task.lane) state.message=task.other
    else if(!Number.isFinite(value)) state.message='Ветвь подходит. Введите число или дробь со знаком /.'
    else if(Math.abs(value-task.answer)>1e-7) state.message='Ветвь подходит. '+task.hint
    else {
      state.ok=true
      state.message='Верно. '+task.steps[2]
    }
    report()
    $('.ar-message').scrollIntoView({block:'nearest'})
  }
  function build() {
    const keys=state.built
    const done=keys.length===paths[0].length
    if(!state.recall) {
      state.lane=done?lane(keys[1]):undefined
      state.node=keys.at(-1)
    }
    const options=terms.filter(k=>!keys.includes(k)).sort((a,b)=>title(a).localeCompare(title(b),'ru'))
    const trace=keys.map((key,j)=>{
      const label=j?route.labels[lane(keys[1])*3+j-1]:''
      return (j?'<span>↓ '+inline(label)+'</span>':'')+'<div>'+link(key)+'</div>'
    }).join('')
    $('.ar-rebuild').innerHTML='<div class="ar-trace">'+trace+
      (done?'':'<div class="ar-empty">'+(keys.length?'Следующий шаг':'С чего начнёте?')+'</div>')+'</div>'+
      (done?'':'<div class="ar-choices">'+options.map(k=>button('data-ar-add="'+k+'"',name(k))).join('')+'</div>')+
      '<p role="status" class="ar-message'+(done?' ar-success':'')+'">'+inline(done?'Цепочка совпадает с картой. Объясните, когда стоит выбрать другую ветвь.':state.tip||'')+'</p>'+
      (keys.length?'<div class="ar-tools">'+button('data-ar-undo','На шаг назад')+button('data-ar-reset','Начать заново')+'</div>':'')
    select()
  }
  function rebuild(el) {
    const keys=state.built, key=el.dataset.arAdd
    state.tip=''
    if(el.hasAttribute('data-ar-reset')) keys.length=0
    else if(el.hasAttribute('data-ar-undo')) keys.pop()
    else if(paths.some(p=>keys.every((v,j)=>p[j]===v) && p[keys.length]===key)) keys.push(key)
    else state.tip=!keys.length?'Найдите общее начало обеих ветвей. У выбранного понятия есть предыдущий шаг.':
      'От «'+title(keys.at(-1))+'» к «'+title(key)+'» нет прямой стрелки в этой схеме. Попробуйте другой шаг.'
    build()
    const focus=(state.tip && $('[data-ar-add="'+key+'"]'))||$('[data-ar-add]')||$('[data-ar-show]')
    focus.focus({preventScroll:true})
  }
  function render() {
    round=session.round
    state=session.attempts[round]
    check=round===2
    task=route.rounds[round]
    const question=check?'Как восстановить маршрут?':task.question
    const h=question.endsWith('?')?inline(question.slice(0,-1))+'<span class="punctuation">?</span>':inline(question)
    const intro=check?'Соберите одну из двух цепочек по памяти. Выберите четыре понятия по порядку, от общего начала до результата.':task.task
    const worked=check?route.rounds.map((r,i)=>'<h3>'+stages[i]+'</h3>'+solvedSteps(r)).join(''):solvedSteps(task)
    const recall=check?'<div class="ar-rebuild"'+(state.recall?' hidden':'')+'></div>'+
      button('data-ar-recall',state.recall?'Вернуться к своей цепочке':'Открыть схему с формулами'):''
    wrap.innerHTML='<div class="map-page"><div class="case-read">'+
      '<section class="map-intro"><div class="case-rounds" role="group" aria-label="Этапы маршрута">'+
      stages.map((t,i)=>button('data-ar-round="'+i+'"',t,'aria-pressed="'+(i===round)+'"')).join('')+'</div>'+
      '<h2>'+h+'</h2><p>'+inline(intro)+'</p></section>'+
      '<section class="case-actions">'+answerPanel()+
      '<details data-ar-solution'+open(state.example)+'><summary>'+(check?'Сверить рассуждение':'Показать разбор')+'</summary>'+worked+'</details>'+
      button('data-ar-next',stages[(round+1)%3]+' →','class="ar-btn"')+'</section></div>'+
      '<section class="case-board" aria-label="Карта решений"><div class="map-guide"><span>'+
      (check?'Восстановите ход решения':'Выберите ветвь на схеме')+'</span>'+
      button('data-ar-show','<svg class="ico" aria-hidden="true"><use href="#map"/></svg> На общей карте')+'</div>'+
      '<div class="map-network"'+(check&&!state.recall?' hidden':'')+'>'+network()+'<div class="ar-info" aria-live="polite"></div></div>'+
      recall+'</section></div>'
    if(check) {
      $('textarea').value=state.notes||''
      $('textarea').oninput=e=>{state.notes=e.target.value}
      build()
    } else {
      $('input').value=state.input||''
      $('input').oninput=e=>{state.input=e.target.value;resetFeedback()}
      $('form').onsubmit=e=>{e.preventDefault();verify()}
      report()
    }
    const current=state
    const aid=$('[data-ar-hint]'), solution=$('[data-ar-solution]')
    if(aid) aid.ontoggle=()=>{current.hint=aid.open}
    solution.ontoggle=()=>{
      if(!wrap.contains(solution) || current!==state) return
      const wasOpen=current.example
      current.example=solution.open
      if(!check && !wasOpen && solution.open && state.lane!==task.lane) {
        resetFeedback()
        state.lane=task.lane
        state.node=route.lanes[task.lane][0]
        select()
      }
    }
    select()
    wrap.scrollTop=0
    fit()
  }
  wrap.onclick=e=>{
    const el=e.target.closest('button')
    if(!el||el.disabled) return
    if(el.matches('[data-ar-round],[data-ar-next]')) {
      session.round=el.hasAttribute('data-ar-next')?(round+1)%3:+el.dataset.arRound
      render()
      $('[data-ar-round][aria-pressed=true]').focus({preventScroll:true})
    } else if(el.hasAttribute('data-ar-show')) {
      if(state.lane!=null) showPath([...paths[state.lane]])
    } else if(el.hasAttribute('data-ar-recall')) {
      state.recall=!state.recall
      render()
      $('[data-ar-recall]').focus({preventScroll:true})
    } else if(el.closest('.ar-rebuild')) rebuild(el)
    else if(el.dataset.arNode) {
      const key=el.dataset.arNode, side=lane(key)
      if(side!==-1 && side!==state.lane) {
        state.lane=side
        resetFeedback()
        if(!check) $('[data-ar-solution]').open=false
      }
      state.node=key
      select()
    }
  }
  render()
  watch=new ResizeObserver(fit)
  watch.observe(wrap)
  document.fonts.ready.then(fit)
}
})()
