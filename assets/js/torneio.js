/* 7 a 0: Arena Multiverso — Copa do Multiverso (mata-mata):
   lobby só inicia com todos prontos, timer de escolha no draft e batalhas ao vivo no chaveamento. */
(function () {
  const PICK_SECONDS = 20;   // tempo padrão por escolha no draft do mata-mata (o dono da sala pode trocar: 20s, 30s ou ilimitado)
  const REROLL_SPIN_MS = 1600; // folga para a roleta girar depois de um reroll
  // Velocidade das batalhas da Copa (o dono da sala escolhe): análise antes do 1º ato e intervalo entre os atos
  const SPEEDS = { NORMAL: { intro: 6000, act: 4500, label: '▶️ Normal' }, LENTA: { intro: 9000, act: 7000, label: '🐢 Lenta' } };
  const speedKey = () => { const st = ctx && ctx.state.tournament && ctx.state.tournament.settings; return st && SPEEDS[st.speed] ? st.speed : 'NORMAL'; };
  const INTRO = () => SPEEDS[speedKey()].intro;
  const ACT = () => SPEEDS[speedKey()].act;
  const PLAY = () => INTRO() + 4 * ACT(); // duração de uma rodada ao vivo
  const RESULTS_MS = 12000;  // tempo vendo os resultados antes da próxima rodada começar sozinha
  const BRACKET_INTRO_MS = 6000; // tempo vendo o chaveamento sorteado antes da 1ª rodada
  const FALLBACK_MS = 15000; // se o dono da sala sumir, outro aparelho inicia a rodada depois deste tempo

  let ctx = null;
  const T = {
    pickKey: null, deadline: 0, pickTimer: null, autoBusy: false,
    firstBracketView: true, watching: null, liveTimer: null, liveSig: '',
    autoStartTimer: null, lastRerolls: null,
    roundSeen: {}, bracketSeen: null, autoKey: null, autoTimer: null, scrollTo: false
  };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cleanName = s => String(s == null ? '' : s).replace(/[<>"'`&\\]/g, '').trim().slice(0, 24);

  function init(c) { ctx = c; }

  // ---------- Higiene dos dados vindos da sala online ----------
  function cleanRoom(t, prevParts) {
    (t.participants || []).forEach((p, i) => {
      if (!p) return;
      p.name = cleanName(p.name) || `Vaga #${i + 1}`;
      if (p.squad) p.squad.ownerName = cleanName(p.squad.ownerName) || p.name;
      const prev = prevParts && prevParts[i];
      // Não deixa um snapshot atrasado apagar picks que este aparelho acabou de fazer
      // (só durante o draft: ao voltar para o lobby em "Jogar novamente", os times zerados do dono valem)
      if (t.phase === 'SIMULTANEOUS_DRAFT' && prev && prev.playerId === ctx.localSessionId && p.playerId === ctx.localSessionId) {
        const cPrev = ctx.getSquadTotals(prev.squad).count, cNew = ctx.getSquadTotals(p.squad).count;
        if (cPrev > cNew) { p.squad = prev.squad; p.draftProgress = prev.draftProgress; }
      }
    });
  }

  // ---------- Lobby ----------
  function lobbyStatus(t) {
    const parts = t.participants || [];
    const players = parts.filter(p => p.occupantType === 'PLAYER');
    const empty = parts.filter(p => p.occupantType === 'EMPTY').length;
    const ready = players.filter(p => p.ready).length;
    let reason = '';
    if (!players.length) reason = 'Assuma pelo menos 1 vaga para começar.';
    else if (empty) reason = `Ainda há ${empty} vaga(s) aberta(s): espere os amigos entrarem ou complete com bots.`;
    else if (ready < players.length) reason = `Aguardando ${players.length - ready} jogador(es) marcar(em) Pronto.`;
    const canStart = !reason;
    const html = `<div class="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-bold ${canStart ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'}">
      ${canStart ? '✅ Todos prontos! O dono da sala já pode iniciar o draft.' : `⏳ ${ready}/${players.length} prontos • ${esc(reason)}`}
    </div>`;
    return { canStart, reason, html, ready, total: players.length };
  }

  function isLeader(t) {
    const first = (t.participants || []).find(p => p.occupantType === 'PLAYER');
    return !!first && first.playerId === ctx.localSessionId;
  }

  function handleAutoStart() {
    // v1.6.0: não há início automático; só o dono da sala inicia o draft clicando em Iniciar.
    if (T.autoStartTimer) { clearTimeout(T.autoStartTimer); T.autoStartTimer = null; }
  }

  // ---------- Timer de escolha no draft ----------
  function pickSecs() {
    const st = ctx && ctx.state.tournament && ctx.state.tournament.settings;
    const v = st ? st.pickSeconds : undefined;
    return (v === 0 || v === 20 || v === 30) ? v : PICK_SECONDS; // 0 = ilimitado
  }

  function timerBox() {
    const s = ctx && ctx.state;
    if (!s || s.mode !== 'TOURNAMENT_DRAFT') return '';
    const secs = pickSecs();
    return `<div class="rounded-2xl bg-slate-950/90 border border-slate-800 px-4 py-3 flex items-center gap-4">
      <div class="font-display text-xs font-black uppercase tracking-widest text-slate-400 whitespace-nowrap">⏱️ Tempo da escolha</div>
      <div class="flex-1 h-3 rounded-full bg-slate-800 overflow-hidden"><div id="pick-timer-bar" class="h-full ${secs === 0 ? 'bg-sky-500' : 'bg-emerald-500'} transition-all duration-200" style="width:100%"></div></div>
      <div id="pick-timer-text" class="font-display text-lg font-black ${secs === 0 ? 'text-sky-300' : 'text-emerald-300'} w-12 text-right">${secs === 0 ? '∞' : secs + 's'}</div>
    </div>`;
  }

  function bestAutoPick() {
    const s = ctx.state, squad = s.squads[s.activeDraftPlayer];
    const free = squad.slots.map((sl, i) => ({ sl, i })).filter(x => !x.sl.charId);
    const opts = s.draft.selectedCharId ? [ctx.CHAR_MAP[s.draft.selectedCharId]] : s.draft.options;
    let best = null;
    opts.filter(ch => ch && !ctx.getCardLockReason(ch)).forEach(ch => {
      free.forEach(({ sl, i }) => {
        const ovr = ctx.computeSlotEffectiveStats(ch, sl.role).ovr;
        if (!best || ovr > best.ovr) best = { ch, i, ovr };
      });
    });
    return best;
  }

  function autoPick() {
    const s = ctx.state;
    if (T.autoBusy || s.screen !== 'DRAFT' || s.mode !== 'TOURNAMENT_DRAFT') return;
    if (s.draft.spinning) return; // espera a roleta terminar
    if (s.draft.awaitingSpin) { T.autoBusy = true; ctx.spinEraRoulette(false); setTimeout(() => { T.autoBusy = false; autoPick(); }, 1800); return; }
    let pick = bestAutoPick();
    if (!pick) { // todos os cards bloqueados: sorteia outra obra
      const eras = Object.keys(ctx.ERAS);
      ctx.dealDraftOptionsForEra(eras[Math.floor(Math.random() * eras.length)]);
      pick = bestAutoPick();
      if (!pick) return;
    }
    ctx.showToast(`⏱️ Tempo esgotado! ${pick.ch.name} foi escalado automaticamente.`, 'warning');
    s.draft.selectedCharId = pick.ch.id;
    ctx.assignSelectedCardToSlot(pick.i);
  }

  function tickPick() {
    const s = ctx.state;
    if (s.screen !== 'DRAFT' || s.mode !== 'TOURNAMENT_DRAFT') { stopPick(); return; }
    const secs = pickSecs();
    const bar = document.getElementById('pick-timer-bar');
    const txt = document.getElementById('pick-timer-text');
    if (secs === 0) { // sem limite de tempo
      if (bar && txt) {
        bar.style.width = '100%';
        bar.className = 'h-full bg-sky-500 transition-all duration-200';
        txt.textContent = '∞';
        txt.className = 'font-display text-lg font-black w-12 text-right text-sky-300';
      }
      return;
    }
    const left = Math.max(0, T.deadline - Date.now());
    const sec = Math.ceil(left / 1000);
    if (bar && txt) {
      const pct = Math.min(100, (left / (secs * 1000)) * 100);
      bar.style.width = pct + '%';
      const color = sec <= 5 ? 'bg-rose-500' : (sec <= 10 ? 'bg-amber-400' : 'bg-emerald-500');
      bar.className = `h-full ${color} transition-all duration-200`;
      txt.textContent = Math.min(sec, secs) + 's';
      txt.className = `font-display text-lg font-black w-12 text-right ${sec <= 5 ? 'text-rose-400 animate-pulse' : (sec <= 10 ? 'text-amber-300' : 'text-emerald-300')}`;
    }
    if (left <= 0) autoPick();
  }

  function stopPick() { if (T.pickTimer) { clearInterval(T.pickTimer); T.pickTimer = null; } T.pickKey = null; }

  function handlePickTimer() {
    const s = ctx.state;
    if (s.screen !== 'DRAFT' || s.mode !== 'TOURNAMENT_DRAFT') { stopPick(); return; }
    const key = `${s.tournament.targetSlotIndex}-${s.draft.round}`;
    if (key !== T.pickKey) {
      T.pickKey = key; T.lastRerolls = s.draft.rerolls;
      T.deadline = Date.now() + pickSecs() * 1000; T.autoBusy = false;
    } else if (s.draft.rerolls !== T.lastRerolls) {
      // Reroll: o tempo da escolha recomeça (com folga para a roleta girar)
      if (s.draft.rerolls < T.lastRerolls) { T.deadline = Date.now() + pickSecs() * 1000 + REROLL_SPIN_MS; T.autoBusy = false; }
      T.lastRerolls = s.draft.rerolls;
    }
    if (!T.pickTimer) T.pickTimer = setInterval(tickPick, 200);
    tickPick();
  }

  // ---------- Batalhas do chaveamento: rodada inteira ao vivo e em sincronia (v1.10.0) ----------
  // O dono da sala inicia cada rodada sozinho (sem botão). Cada aparelho marca a hora em que viu a rodada
  // começar e toca a batalha a partir dela: o seu confronto primeiro e, ao terminar, os resultados dos outros.
  function findMatch(id) {
    const rounds = ctx.state.tournament.rounds || [];
    for (let r = 0; r < rounds.length; r++) for (let m = 0; m < rounds[r].length; m++) if (rounds[r][m].id === id) return { m: rounds[r][m], r, i: m };
    return null;
  }

  const roundOf = r => (ctx.state.tournament.rounds || [])[r] || [];
  const roundStarted = r => { const ms = roundOf(r); return ms.length > 0 && ms.every(m => m && m.winner); };
  const roundEnd = r => (T.roundSeen[r] == null ? Infinity : T.roundSeen[r] + PLAY());
  const roundDone = r => roundStarted(r) && Date.now() >= roundEnd(r);
  const roundPlaying = r => roundStarted(r) && !roundDone(r);
  const isMine = p => !!p && p.playerId === ctx.localSessionId;

  // Confronto que cada um assiste primeiro: o seu; se você não está na rodada, o primeiro com jogador humano
  function defaultMatchIdx(r) {
    const ms = roundOf(r);
    let i = ms.findIndex(m => m && (isMine(m.p1) || isMine(m.p2)));
    if (i < 0) i = ms.findIndex(m => m && !(isBotP(m.p1) && isBotP(m.p2)));
    return i < 0 ? 0 : i;
  }

  // Quando o próximo início automático acontece (hora local) — usado no contador e no agendamento do dono
  function nextRoundAt() {
    const t = ctx.state.tournament;
    const rounds = t.rounds || [];
    const r = rounds.findIndex((ms, idx) => !roundStarted(idx));
    if (r < 0) return null;
    if (r === 0) return T.bracketSeen == null ? null : { r, at: T.bracketSeen + BRACKET_INTRO_MS };
    if (T.roundSeen[r - 1] == null) return null;
    return { r, at: T.roundSeen[r - 1] + PLAY() + RESULTS_MS };
  }

  function watch(id) {
    const f = findMatch(id);
    if (!f) return;
    // Rodada ainda passando: entra no mesmo ponto em que todos estão. Rodada encerrada: replay do começo.
    T.watching = { id, replayStart: roundDone(f.r) ? Date.now() : null };
    startTicker();
    ctx.render();
    setTimeout(() => document.getElementById('live-match-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  function closeLive() { T.watching = null; ctx.render(); }

  function liveProgress() {
    if (!T.watching) return null;
    const f = findMatch(T.watching.id);
    if (!f || !f.m.winner || !f.m.p1 || !f.m.p2) return null;
    const start = T.watching.replayStart || T.roundSeen[f.r];
    if (start == null) return null;
    const res = ctx.simulateFullBattleActs(f.m.p1.squad, f.m.p2.squad, f.m.seed || 1);
    const el = Date.now() - start;
    const shown = el < INTRO() ? 0 : Math.min(res.acts.length, Math.floor((el - INTRO()) / ACT()) + 1);
    const done = el >= INTRO() + res.acts.length * ACT();
    return { f, res, shown, done };
  }

  function isPlaying(id) {
    const f = findMatch(id);
    return !!f && !!f.m.winner && roundPlaying(f.r);
  }

  // Relógio da tela: redesenha só quando algo visível muda (ato revelado, fim da rodada, contador)
  function tickerSig() {
    const p = liveProgress();
    const nx = nextRoundAt();
    const rounds = ctx.state.tournament.rounds || [];
    return [p ? `${T.watching.id}|${p.shown}|${p.done}` : '-', rounds.map((_, r) => (roundDone(r) ? 'd' : roundPlaying(r) ? 'p' : 'w')).join(''), nx ? Math.max(0, Math.ceil((nx.at - Date.now()) / 1000)) : '-'].join('#');
  }
  function startTicker() {
    if (T.liveTimer) return;
    T.liveTimer = setInterval(() => {
      const s = ctx.state;
      if (s.screen !== 'TOURNAMENT' || !s.tournament || s.tournament.phase !== 'BRACKET') { stopTicker(); return; }
      const sig = tickerSig();
      if (sig === T.liveSig) return;
      T.liveSig = sig;
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
      ctx.render();
    }, 250);
  }
  function stopTicker() { if (T.liveTimer) { clearInterval(T.liveTimer); T.liveTimer = null; } }

  function handleRounds() {
    const s = ctx.state, t = s.tournament;
    if (s.screen !== 'TOURNAMENT' || !t || t.phase !== 'BRACKET') return;
    const rounds = t.rounds || [];
    const now = Date.now();
    if (T.bracketSeen == null) T.bracketSeen = now;

    rounds.forEach((ms, r) => {
      if (!roundStarted(r) || T.roundSeen[r] != null) return;
      if (T.firstBracketView) {
        // Entrou (ou recarregou) com a Copa em andamento: rodada recente continua de onde está; antigas já aparecem prontas
        const age = now - (ms[0].startedAt || 0);
        T.roundSeen[r] = age >= 0 && age < PLAY() ? now - age : now - PLAY() - RESULTS_MS - 1;
      } else {
        T.roundSeen[r] = now;
      }
      if (now < roundEnd(r)) {
        T.watching = { id: ms[defaultMatchIdx(r)].id, replayStart: null };
        T.scrollTo = true;
      }
    });
    T.firstBracketView = false;

    // Início automático da próxima rodada: o dono da sala na hora; os outros só assumem se ele sumir
    const nx = nextRoundAt();
    if (nx) {
      const key = `${nx.r}`;
      if (T.autoKey !== key) {
        T.autoKey = key;
        if (T.autoTimer) clearTimeout(T.autoTimer);
        const delay = Math.max(0, nx.at - now) + (ctx.isRoomHost(t) ? 0 : FALLBACK_MS);
        T.autoTimer = setTimeout(() => {
          T.autoTimer = null;
          const st = ctx.state.tournament;
          if (st.phase === 'BRACKET' && ctx.state.screen === 'TOURNAMENT' && roundOf(nx.r).length && !roundStarted(nx.r)) ctx.simulateTournamentRound(nx.r);
        }, delay);
      }
    }
    startTicker();
    if (T.scrollTo) {
      T.scrollTo = false;
      setTimeout(() => document.getElementById('live-match-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }
  }

  function revealed(r, i) {
    const m = roundOf(r)[i];
    return !!m && !!m.winner && roundDone(r);
  }

  function sideLabel(r, i, side) {
    // Na rodada seguinte, só mostra quem avançou depois que a rodada de origem terminou de passar
    if (r === 0) return null;
    const src = i * 2 + (side === 1 ? 0 : 1);
    return revealed(r - 1, src) ? null : 'A definir…';
  }

  function scoreAt(acts, n) {
    let a = 0, b = 0;
    acts.slice(0, n).forEach(x => { if (x.winner === 1) a += x.pts; else if (x.winner === 2) b += x.pts; else { a += x.pts / 2; b += x.pts / 2; } });
    return [a, b];
  }

  const roundTitle = (r, total) => { const n = roundOf(r).length; return n === 1 ? 'Grande Final' : (n === 2 ? 'Semifinais' : `Rodada ${r + 1}`); };

  // Resultados da rodada: aparecem para todos quando a rodada termina de passar
  function renderRoundResults() {
    const t = ctx.state.tournament;
    const rounds = t.rounds || [];
    let r = -1;
    for (let k = rounds.length - 1; k >= 0; k--) if (roundStarted(k)) { r = k; break; }
    if (r < 0) return '';
    const ms = roundOf(r);
    const done = roundDone(r);
    const nx = nextRoundAt();
    const secs = nx ? Math.max(0, Math.ceil((nx.at - Date.now()) / 1000)) : 0;
    return `
      <div class="rounded-3xl bg-surface border border-slate-800 p-5 space-y-3 shadow-xl">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-display text-base sm:text-lg font-bold text-white">${done ? '📋 Resultados' : '⚔️ Confrontos ao vivo'} • ${roundTitle(r)}</h3>
          ${done && nx ? `<span class="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs font-bold text-amber-300">⏭️ ${roundTitle(nx.r)} começa em ${secs}s</span>` : ''}
          ${!done ? '<span class="px-3 py-1 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300 animate-pulse">🔴 Todos os confrontos da rodada acontecem agora</span>' : ''}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${ms.map((m, i) => {
            const mine = isMine(m.p1) || isMine(m.p2);
            const w = done ? m.winner : null;
            const row = pp => `<div class="flex items-center justify-between text-xs ${w && w.name === pp.name ? 'text-emerald-300 font-extrabold' : 'text-slate-300'}"><span class="truncate">${isBotP(pp) ? '🤖 ' : ''}${esc(pp.name)}${isMine(pp) ? ' <em class="text-sky-300 not-italic">(você)</em>' : ''}</span><span>OVR ${ctx.getSquadTotals(pp.squad).ovr}</span></div>`;
            return `<div class="rounded-2xl border ${mine ? 'border-sky-500/50' : 'border-slate-800'} bg-slate-950/60 p-3 space-y-1.5">
              ${row(m.p1)}<div class="text-center text-[10px] text-slate-600 font-bold">VS</div>${row(m.p2)}
              ${done
                ? `<div class="pt-1 border-t border-slate-800 flex items-center justify-between text-[11px] font-bold text-amber-300"><span class="truncate">🏆 ${esc(m.winner.name)}</span><span>${esc(m.scoreText)}</span></div>
                   <button onclick="ArenaTorneio.watch('${m.id}')" class="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300">🔁 Rever batalha</button>`
                : `<button onclick="ArenaTorneio.watch('${m.id}')" class="w-full py-1.5 rounded-xl ${T.watching && T.watching.id === m.id ? 'bg-rose-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'} text-[11px] font-bold">${T.watching && T.watching.id === m.id ? '👁️ Assistindo' : '🔴 Assistir'}</button>`}
            </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  function renderLivePanel() {
    const p = liveProgress();
    if (!p) return '';
    const { f, res, shown, done } = p;
    const s1 = f.m.p1.squad, s2 = f.m.p2.squad;
    const n1 = esc(f.m.p1.name), n2 = esc(f.m.p2.name);
    const an = ctx.analyzeMatchup(s1, s2);
    const [c1, c2] = scoreAt(res.acts, shown);
    const next = !done && shown < res.acts.length ? res.acts[shown] : null;
    const winnerName = res.winner === 1 ? n1 : n2;
    const t1 = ctx.getSquadTotals(s1), t2 = ctx.getSquadTotals(s2);
    return `
      <div id="live-match-panel" class="rounded-3xl bg-surface border-2 ${done ? 'border-emerald-500/60' : 'border-rose-500/60'} p-5 sm:p-6 space-y-4 shadow-2xl animate-enter">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="px-2.5 py-0.5 rounded-lg text-xs font-extrabold ${done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300 animate-pulse'}">${done ? '✅ Confronto encerrado' : '🔴 AO VIVO'} • ${roundTitle(f.r)}${isMine(f.m.p1) || isMine(f.m.p2) ? ' • seu confronto' : ''}</span>
          <button onclick="ArenaTorneio.closeLive()" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300">✕ Fechar</button>
        </div>
        <div class="flex items-center justify-center gap-4 sm:gap-10 text-center">
          <div class="flex-1 text-right"><div class="font-display text-sm sm:text-xl font-bold text-purple-300 truncate">${n1}</div><div class="text-xs text-slate-400">OVR ${t1.ovr} • ${f.m.p1.formationKey || ''}</div></div>
          <div class="px-5 py-2.5 rounded-2xl bg-slate-950 border border-slate-700 font-display text-2xl sm:text-4xl font-black text-white">${c1} <span class="text-slate-600 text-xl">x</span> ${c2}</div>
          <div class="flex-1 text-left"><div class="font-display text-sm sm:text-xl font-bold text-amber-300 truncate">${n2}</div><div class="text-xs text-slate-400">OVR ${t2.ovr} • ${f.m.p2.formationKey || ''}</div></div>
        </div>
        <div class="space-y-2">
          <div class="flex items-center justify-between text-xs font-display font-black"><span class="text-purple-300">${an.prob1}%</span><span class="text-amber-300">${an.prob2}%</span></div>
          <div class="w-full h-3 rounded-full bg-slate-950 border border-slate-700 overflow-hidden flex">
            <div style="width:${an.prob1}%" class="h-full bg-gradient-to-r from-purple-600 to-sky-500"></div><div style="width:${an.prob2}%" class="h-full bg-gradient-to-r from-amber-500 to-rose-600"></div>
          </div>
        </div>
        <div class="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 space-y-1.5">
          <div class="font-display text-sm font-bold text-white">${an.verdictTitle}</div>
          <div class="text-xs sm:text-sm text-slate-300 leading-relaxed">${an.verdictLog}</div>
        </div>
        <div class="space-y-3">
          ${res.acts.slice(0, shown).map(a => `
            <div class="rounded-2xl bg-slate-950/70 border ${a.winner === 1 ? 'border-purple-500/40' : (a.winner === 2 ? 'border-amber-500/40' : 'border-slate-700')} p-4 space-y-1.5 animate-enter">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-display text-sm font-bold text-white">${a.title}</span>
                <span class="px-2 py-0.5 rounded-lg text-[11px] font-extrabold ${a.winner === 1 ? 'bg-purple-500/20 text-purple-300' : (a.winner === 2 ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-300')}">${a.winner === 1 ? `${n1} +${a.pts}` : (a.winner === 2 ? `${n2} +${a.pts}` : 'Empate')}</span>
              </div>
              <div class="text-[11px] text-slate-500">🎲 Chance no ato: ${n1} ${a.p1}% • ${n2} ${100 - a.p1}%${a.upset ? ' • <span class="text-amber-300 font-bold">🦓 Zebra!</span>' : ''}</div>
              <p class="text-xs sm:text-sm text-slate-200">${a.narrative}</p>
            </div>`).join('')}
          ${next ? `<div class="rounded-2xl border border-dashed border-slate-700 p-3 text-center text-xs text-slate-400 animate-pulse">⚔️ ${shown === 0 ? 'Analisando os esquadrões…' : 'Próximo:'} ${esc(next.title)}</div>` : ''}
        </div>
        ${done ? `
          <div class="rounded-2xl bg-gradient-to-r from-emerald-950/80 to-purple-950/80 border border-emerald-400/50 p-4 text-center space-y-1">
            ${res.is7a0Sweep ? '<div class="text-[11px] font-black uppercase tracking-widest text-amber-300">🔥 Massacre histórico • 7 a 0 no Multiverso! 🔥</div>' : ''}
            <div class="font-display text-lg sm:text-2xl font-black text-white">🏆 ${winnerName} avança! <span class="text-slate-400 text-base">(${res.score1} x ${res.score2})</span></div>
          </div>
          <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
            ${[[f.m.p1, n1, res.winner === 1], [f.m.p2, n2, res.winner === 2]].map(([pp, nm, won]) => `
              <div class="rounded-2xl bg-slate-950/60 border ${won ? 'border-emerald-500/50' : 'border-slate-800'} p-3 space-y-2">
                <div class="text-xs font-bold ${won ? 'text-emerald-300' : 'text-slate-400'}">${won ? '🏆' : '💀'} ${nm}</div>
                <div class="grid grid-cols-4 sm:grid-cols-7 gap-2">${pp.squad.slots.map((sl, i) => ctx.renderSquareSquadCard(sl, i, false, null, ctx.getSquadCombos ? ctx.getSquadCombos(pp.squad).cardBonus[i] : 0)).join('')}</div>
              </div>`).join('')}
          </div>` : ''}
      </div>`;
  }

  const isBotP = p => !!p && (p.occupantType === 'BOT' || p.isAI);

  // ---------- Configurações da sala (lobby) ----------
  function settingsBox(t) {
    const st = t.settings && t.settings.pickSeconds;
    const secs = (st === 0 || st === 20 || st === 30) ? st : PICK_SECONDS;
    const host = !!ctx.isRoomHost(t);
    const opts = [[20, '20s'], [30, '30s'], [0, '∞ Ilimitado']];
    return `<div class="rounded-2xl bg-surface border border-slate-800 p-4 flex flex-wrap items-center gap-3">
      <span class="font-display text-xs font-black uppercase tracking-widest text-slate-400">⏱️ Tempo por escolha no draft</span>
      <div class="flex flex-wrap gap-2">${opts.map(([v, l]) => `<button ${host ? `onclick="ArenaTorneio.setPickSeconds(${v})"` : 'disabled'} class="px-3 py-1.5 rounded-xl text-xs font-bold border ${secs === v ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-800 text-slate-300 border-slate-700'} ${host ? 'hover:bg-emerald-500/80' : 'cursor-not-allowed opacity-80'}">${l}</button>`).join('')}</div>
      <span class="font-display text-xs font-black uppercase tracking-widest text-slate-400 sm:ml-4">⚔️ Velocidade das batalhas</span>
      <div class="flex flex-wrap gap-2">${Object.entries(SPEEDS).map(([k, sp]) => `<button ${host ? `onclick="ArenaTorneio.setSpeed('${k}')"` : 'disabled'} title="${sp.intro / 1000}s de análise + ${sp.act / 1000}s entre os atos" class="px-3 py-1.5 rounded-xl text-xs font-bold border ${speedKey() === k ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-slate-800 text-slate-300 border-slate-700'} ${host ? 'hover:bg-emerald-500/80' : 'cursor-not-allowed opacity-80'}">${sp.label}</button>`).join('')}</div>
      ${host ? '' : '<span class="text-[11px] text-slate-500">Só o dono da sala altera.</span>'}
    </div>`;
  }

  function setPickSeconds(v) {
    const t = ctx.state.tournament;
    if (!ctx.isRoomHost(t) || (v !== 0 && v !== 20 && v !== 30)) return;
    t.settings = { ...(t.settings || {}), pickSeconds: v };
    ctx.syncRoom();
    ctx.render();
  }

  function setSpeed(k) {
    const t = ctx.state.tournament;
    if (!ctx.isRoomHost(t) || !SPEEDS[k]) return;
    t.settings = { pickSeconds: PICK_SECONDS, ...(t.settings || {}), speed: k };
    ctx.syncRoom();
    ctx.render();
  }

  function renderBracket() {
    const t = ctx.state.tournament;
    const rounds = t.rounds || [];
    const totalRounds = Math.max(rounds.length, Math.round(Math.log2(t.size || (rounds[0] ? rounds[0].length * 2 : 4))));
    const cols = Array.from({ length: totalRounds }, (_, r) => rounds[r] || Array(Math.max(1, (t.size || 8) / 2 ** (r + 1))).fill(null));
    const final = rounds.length && rounds[rounds.length - 1].length === 1 ? rounds[rounds.length - 1][0] : null;
    const showChampion = t.champion && final && revealed(rounds.length - 1, 0);
    const roundName = (ms, r) => (ms.length === 1 ? 'Grande Final' : (ms.length === 2 ? 'Semifinais' : `Rodada ${r + 1}`));
    const nx = nextRoundAt();
    const secs = nx ? Math.max(0, Math.ceil((nx.at - Date.now()) / 1000)) : 0;
    const waitingFirst = nx && nx.r === 0;
    return `
      <div class="space-y-6 animate-enter">
        <div class="rounded-3xl bg-surface border border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span class="px-2.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-extrabold">Sala ${esc(t.roomCode)} • Chaveamento</span>
            <h2 class="font-display text-xl sm:text-2xl font-black text-white mt-1">Copa Mata-Mata do Multiverso</h2>
            <p class="text-xs text-slate-400">🎲 Chaveamento sorteado. Cada rodada começa sozinha: todos os confrontos acontecem ao mesmo tempo, você assiste ao seu ao vivo, ato por ato, e depois vê os resultados dos outros. A próxima rodada começa automaticamente.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="goHome()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white">Voltar ao Início</button>
          </div>
        </div>
        ${showChampion ? `
          <div class="rounded-3xl bg-gradient-to-r from-amber-950/90 via-surface to-emerald-950/90 border-2 border-amber-400 p-6 text-center space-y-2 shadow-2xl">
            <div class="text-xs font-extrabold uppercase tracking-widest text-amber-300">👑 Grande Campeão do Torneio 👑</div>
            <h3 class="font-display text-2xl sm:text-4xl font-black text-white">${esc(t.champion.name)}</h3>
            ${ctx.isRoomHost(t)
              ? `<button onclick="restartTournamentLobby()" class="mt-2 px-6 py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 font-display font-bold text-xs text-white">🔁 Jogar novamente (mesma sala)</button>`
              : `<p class="text-xs text-slate-400 pt-1">⏳ Aguardando o dono da sala reiniciar para jogar novamente…</p>`}
          </div>` : ''}
        ${waitingFirst ? `
          <div class="rounded-3xl bg-gradient-to-r from-emerald-950/80 via-surface to-sky-950/80 border border-emerald-400/50 p-5 text-center space-y-1 shadow-xl">
            <div class="font-display text-lg sm:text-2xl font-black text-white">⚔️ ${roundTitle(0)} começa em ${secs}s</div>
            <div class="text-xs text-slate-300">Confira o chaveamento abaixo. Você vai direto para o seu confronto.</div>
          </div>` : ''}
        ${renderLivePanel()}
        ${renderRoundResults()}
        <div class="bk-scroll"><div class="bk-tree">
          ${cols.map((ms, r) => `
            <div class="bk-round">
              <div class="bk-title font-display">${roundName(ms, r)}</div>
              <div class="bk-col">
              ${ms.map((m, i) => {
                const hasPrev = r > 0, hasNext = true;
                const slot = inner => `<div class="bk-slot ${hasPrev ? 'bk-prev' : ''} bk-next ${ms.length > 1 ? (i % 2 === 0 ? 'bk-top' : 'bk-bot') : ''}">${inner}</div>`;
                if (!m) return slot(`<div class="bk-card bk-empty bk-has-next ${hasPrev ? 'bk-has-prev' : ''}"><div class="bk-name">A definir</div><div class="bk-vs">VS</div><div class="bk-name">A definir</div></div>`);
                const l1 = sideLabel(r, i, 1), l2 = sideLabel(r, i, 2);
                const playing = isPlaying(m.id);
                const shownWinner = revealed(r, i);
                const w = shownWinner ? m.winner : null;
                const row = (pp, lbl) => `
                  <div class="flex items-center justify-between text-xs ${w && w.name === pp.name ? 'text-emerald-300 font-extrabold' : 'text-slate-300'}">
                    <span class="truncate">${lbl ? `<em class="text-slate-500">${lbl}</em>` : esc(pp.name)}</span>
                    <span>${lbl ? '' : `OVR ${ctx.getSquadTotals(pp.squad).ovr}`}</span>
                  </div>`;
                const winnerBlock = `
                  <div class="pt-1 border-t border-slate-800 flex items-center justify-between text-[11px] font-bold text-amber-300">
                    <span class="truncate">Vencedor: ${w ? esc(w.name) : ''}</span><span>${esc(m.scoreText)}</span>
                  </div>`;
                let body;
                if (playing) {
                  body = `<button onclick="ArenaTorneio.watch('${m.id}')" class="w-full py-2 rounded-xl bg-rose-600/80 text-xs font-bold text-white animate-pulse">🔴 Ao vivo — assistir</button>`;
                } else if (w) {
                  body = `${winnerBlock}
                    <button onclick="ArenaTorneio.watch('${m.id}')" class="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300">🔁 Rever batalha</button>`;
                } else if (l1 || l2) {
                  body = `<div class="text-center text-[11px] text-slate-500">Aguardando a rodada anterior…</div>`;
                } else {
                  body = `<div class="text-center text-[11px] text-emerald-300 font-bold">${nx && nx.r === r ? `⏳ Começa sozinho em ${secs}s` : '⏳ Começa automaticamente'}</div>`;
                }
                return slot(`<div class="bk-card ${playing ? 'bk-live' : ''} ${hasNext ? 'bk-has-next' : ''} ${hasPrev ? 'bk-has-prev' : ''}">
                    ${row(m.p1, l1)}<div class="bk-vs">VS</div>${row(m.p2, l2)}
                    ${body}
                  </div>`);
              }).join('')}
              </div>
            </div>`).join('')}
          <div class="bk-round">
            <div class="bk-title font-display">Campeão</div>
            <div class="bk-col"><div class="bk-slot bk-prev"><div class="bk-card bk-trophy bk-has-prev">🏆<div class="text-xs font-display font-black text-amber-300 mt-1">${showChampion ? esc(t.champion.name) : '???'}</div></div></div></div>
          </div>
        </div></div>
      </div>`;
  }

  function afterRender() {
    if (!ctx) return;
    handlePickTimer();
    handleAutoStart();
    // Fora do chaveamento (lobby/draft), zera o que era da Copa anterior
    const t = ctx.state.tournament;
    if (!t || t.phase !== 'BRACKET' || ctx.state.screen !== 'TOURNAMENT') {
      if (!t || t.phase !== 'BRACKET') {
        T.roundSeen = {}; T.bracketSeen = null; T.watching = null; T.autoKey = null; T.firstBracketView = true;
        if (T.autoTimer) { clearTimeout(T.autoTimer); T.autoTimer = null; }
      }
      return;
    }
    handleRounds();
  }

  window.ArenaTorneio = { init, cleanRoom, cleanName, lobbyStatus, timerBox, settingsBox, setPickSeconds, renderBracket, watch, closeLive, setSpeed, afterRender, PICK_SECONDS };
})();
