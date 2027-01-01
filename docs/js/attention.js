// Attention is inferred from the in-game camera and interaction state, never a webcam or eye tracker.
import { END, HAN, lang, say } from './text.js';

const COPY = {
  en: ['Where your attention went', 'Your journey', 'Full-colour reference', 'A reference painting with all pigments visible, not another playthrough.', 'Estimated attention from view direction and interactions, during active play. Not eye tracking.', 'People', 'Other', 'No recorded time', 'Close', 'Attention by season'],
  zh: ['回望这一生的目光', '你走过的画卷', '全彩参照', '全彩参照呈现同一片风景的全部色彩，并非另一场游戏的结果。', '根据游戏内视角与互动状态统计有效游玩时间，并非眼动追踪。', '亲人与陪伴', '其他', '尚无记录', '合卷', '四季目光'],
  es: ['Dónde estuvo tu atención', 'Tu viaje', 'Referencia a todo color', 'La misma escena con todos sus pigmentos visibles, no otra partida.', 'Estimación durante el juego basada en la dirección de la vista y las interacciones; no es seguimiento ocular.', 'Personas', 'Otros', 'Sin datos', 'Cerrar', 'Atención por estación'],
  fr: ['Où allait votre attention', 'Votre voyage', 'Référence en couleurs', 'Le même paysage en couleur, pas une autre partie.', 'Estimation pendant le jeu selon la direction de la vue et les interactions, sans suivi oculaire.', 'Proches', 'Autres', 'Aucune donnée', 'Fermer', 'Attention par saison'],
  de: ['Wohin deine Aufmerksamkeit ging', 'Deine Reise', 'Farbreferenz', 'Dieselbe Landschaft in voller Farbe, kein weiterer Spieldurchlauf.', 'Schätzung aus Blickrichtung und Interaktion im Spiel, kein Eye-Tracking.', 'Menschen', 'Sonstiges', 'Keine Daten', 'Schließen', 'Aufmerksamkeit nach Jahreszeit'],
  pt: ['Onde esteve sua atenção', 'Sua jornada', 'Referência colorida', 'A mesma paisagem em cores, não outra partida.', 'Estimativa durante o jogo pela direção da visão e interações, sem rastreamento ocular.', 'Pessoas', 'Outros', 'Sem dados', 'Fechar', 'Atenção por estação'],
  ja: ['まなざしの行方', 'あなたの旅', '全色の参照画', '同じ風景を全色で表示した参照画で、別のプレイ結果ではありません。', 'ゲーム中の視点と操作から推定した時間です。視線追跡ではありません。', '大切な人', 'その他', '記録なし', '閉じる', '季節ごとの注意'],
  ko: ['시선이 머문 곳', '당신의 여정', '전체 색상 참고', '같은 풍경의 모든 색을 보여주는 참고 이미지이며 다른 플레이 결과가 아닙니다.', '게임 내 시점 방향과 상호작용으로 추정한 시간이며 안구 추적이 아닙니다.', '소중한 사람', '기타', '기록 없음', '닫기', '계절별 주의'],
  ar: ['أين كان انتباهك', 'رحلتك', 'مرجع بالألوان الكاملة', 'المشهد نفسه بكل ألوانه، وليس تجربة لعب أخرى.', 'تقدير أثناء اللعب من اتجاه الرؤية والتفاعل، وليس تتبع العين.', 'الأشخاص', 'أخرى', 'لا بيانات', 'إغلاق', 'الانتباه حسب الفصل'],
  hi: ['आपका ध्यान कहाँ गया', 'आपकी यात्रा', 'पूर्ण रंग संदर्भ', 'सभी रंगों में वही दृश्य, कोई दूसरा खेल नहीं।', 'खेल के दौरान दृश्य की दिशा और क्रियाओं से अनुमान; आँखों की ट्रैकिंग नहीं।', 'प्रियजन', 'अन्य', 'कोई रिकॉर्ड नहीं', 'बंद करें', 'ऋतु के अनुसार ध्यान'],
};
const COLORS = ['#397a88', '#b8352a', '#4b8a63', '#7586a0', '#b18a4e'];
const groups = (s) => [s.world || 0, (s.person || 0) + (s.child || 0), s.small || 0, s.phone || 0, (s.dream || 0) + (s.worry || 0) + (s.coin || 0) + (s.rider || 0) + (s.game || 0)];
export function percentages(values) {
  const sum = values.reduce((a,b) => a+b, 0);
  if (!sum) return values.map(() => 0);
  const real = values.map(v => v*100/sum), out = real.map(Math.floor);
  const order = real.map((v,i) => [i,v-out[i]]).sort((a,b) => b[1]-a[1]);
  for (let i=0, left=100-out.reduce((a,b)=>a+b,0); i<left;i++) out[order[i][0]]++;
  return out;
}
const el = (tag, cls, text) => { const e=document.createElement(tag); if (cls) e.className=cls; if (text!==undefined) e.textContent=text; return e; };
export function attentionPanel(G) {
  const t=COPY[lang.now] || COPY.en, open=el('button','attention-open',t[0]); open.type='button';
  open.onclick=() => {
    const previous=document.querySelector('.attention-dialog');
    if (previous) return;
    const dlg=el('dialog','attention-dialog'); dlg.setAttribute('aria-label',t[0]); dlg.dir=lang.rtl?'rtl':'ltr';
    const header=el('header','attention-header'), title=el('h2','',t[0]), close=el('button','ghost',t[8]); close.type='button'; close.onclick=()=>dlg.close(); header.append(title,close);
    const labels=[say(END.shares.world),t[5],say(END.shares.small),say(END.shares.phone),t[6]], values=groups(G.journey.share), percent=percentages(values), total=values.reduce((a,b)=>a+b,0);
    const metrics=el('div','attention-metrics');
    labels.forEach((label,i)=>{const item=el('div','attention-metric');item.style.setProperty('--pigment',COLORS[i]);item.append(el('b','',total?percent[i]+'%':'—'),el('span','',label));metrics.append(item);});
    const art=el('div','attention-paintings');
    const figures=G.finale.attentionImages(); figures.forEach((canvas,i)=>{const fig=el('figure');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',t[i+1]);fig.append(canvas,el('figcaption','',t[i+1]));art.append(fig);});
    const seasons=el('div','attention-seasons'); seasons.append(el('h3','',t[9]));
    (G.journey.attentionSeasons || []).forEach((data,i)=>{
      const row=el('div','attention-season'), v=groups(data), sum=v.reduce((a,b)=>a+b,0), pr=percentages(v), bar=el('div','attention-bar');
      row.append(el('span','attention-age',HAN[i]+' · '+(20+20*i)));
      bar.setAttribute('role','img');bar.setAttribute('aria-label',sum?labels.map((l,j)=>l+' '+pr[j]+'%').join(', '):t[7]);
      if (sum) v.forEach((n,j)=>{ if(n<=0)return;const seg=el('span');seg.style.flexGrow=n;seg.style.background=COLORS[j];seg.title=labels[j]+' '+pr[j]+'%';bar.append(seg);});
      else bar.append(el('span','attention-empty',t[7]));row.append(bar);seasons.append(row);
    });
    dlg.append(header,art,el('p','attention-note',t[3]),metrics,seasons,el('p','attention-note',t[4]));
    dlg.addEventListener('close',()=>{dlg.remove();open.focus();},{once:true}); document.body.append(dlg);dlg.showModal();close.focus();
  };
  return open;
}
