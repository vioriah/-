function studyFirstSentence(text) {
  return text.trim().match(/^.*?[.!?](?=\s|$)/us)?.[0] ?? text.trim();
}

function studyParagraph(results, text, authored = false) {
  const paragraph = document.createElement('p');
  if (authored) paragraph.className = 'study-author-note';
  renderMathText(paragraph, authored ? '★ ' + text : text);
  results.append(paragraph);
}

function renderPrerequisiteLogic(results, target, { arrows, cycles }) {
  const summary = arrows.length && studyTopicSummaries[target];
  if (summary) {
    studyParagraph(results, summary, true);
  } else {
    const direct = arrows.filter(arrow => arrow.to === target).map(arrow => arrow.from);
    const connection = edges.find(edge => edge.to === target && direct.includes(edge.from) &&
      edge.explanation && studyRelationCategory(edge.kind, edge.title) !== 'analogy');
    const startingPoint = connection?.from ?? direct[0];
    const known = startingPoint ? studyFirstSentence(articles[startingPoint][0]) : '';
    const idea = connection?.explanation ?? conceptFoundations[target]?.[0];
    const purpose = studyFirstSentence(articles[target][0]);
    const parts = [...new Set([known, idea && studyFirstSentence(idea), purpose].filter(Boolean))];
    studyParagraph(results, parts.join(' '), Boolean(connection?.initiative));
  }
  if(arrows.length){
    const chain=document.createElement('ul');
    chain.className='reading-tags';
    for(const id of [...new Set(arrows.map(edge=>edge.from))].filter(id=>id!==target)){
      const item=document.createElement('li');
      item.append(methodLink({kind:'concept',id},displayName(byId.get(id)),'reading-tag reading-tag-link'));
      chain.append(item);
    }
    results.append(chain);
  }
  if (cycles.length) studyParagraph(results, 'Взаимозависимые темы на этом пути удобнее изучать вместе.');
}

function renderPathLogic(results, path) {
  const source = path[0].from;
  const target = path.at(-1).to;
  const summary = path.every(step => !step.reversed && !step.link.edited) &&
    studyRouteSummaries[[source, ...path.map(step => step.to)].join(':')];
  if (summary) {
    studyParagraph(results, summary, true);
    return;
  }

  const pathList=document.createElement('ol');
  pathList.className='reading-tags';
  for (const id of [source,...path.map(step=>step.to)]) {
    const entry=document.createElement('li');
    entry.append(methodLink({kind:'concept',id},displayName(byId.get(id)),'reading-tag reading-tag-link'));
    pathList.append(entry);
  }
  results.append(pathList);
  const sourceIdea = studyFirstSentence(articles[source][0]);
  const targetIdea = studyFirstSentence(articles[target][0]);
  const last = path.at(-1);
  const connection = last.link.explanation ? last.link :
    edges.find(edge => edge.from === last.link.from && edge.to === last.link.to && edge.explanation);
  const idea = connection?.explanation ? studyFirstSentence(connection.explanation) : '';
  const bridge = path.some(step => step.reversed || step.link.category === 'analogy') && idea
    ? 'Сопоставим эти идеи. ' + idea : idea;
  const parts = [...new Set([sourceIdea, bridge, targetIdea].filter(Boolean))];
  studyParagraph(results, parts.join(' '), Boolean(connection?.initiative));
}
