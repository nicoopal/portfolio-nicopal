/* Conciliador de búsquedas: cruza un aviso de trabajo con evidencia de los proyectos.
   Todo corre en el navegador; el texto pegado no se envía a ningún lado. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const P = window.PROJECTS || {};
  const L = () => (document.documentElement.lang === 'en' ? 1 : 0);
  const T = (pair) => pair[L()];
  const html = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const strip = (s) => s.replace(/<[^>]+>/g, '');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Evidencia: proyecto + índice del dato que se muestra. Los textos salen de projects.js. */
  const ev = (id, fact = 0) => ({ id, fact });
  const METHOD = { href: '#metodo', name: ['Cómo trabajo', 'How I work'] };

  /* Cada requisito: cómo se reconoce en el aviso (sin tildes, en minúsculas), estado y evidencia. */
  const RULES = [
    { k: 'excel', label: ['Excel avanzado', 'Advanced Excel'], st: 'ok', re: /excel|spreadsheet|planilla|hojas? de calculo|\bvba\b|macros?\b/,
      note: ['Fórmulas LET / LAMBDA, y herramientas que reemplazan trabajo manual de Excel.', 'LET / LAMBDA formulas, and tools that replace manual Excel work.'], ev: [ev('split'), ev('batch', 1)] },
    { k: 'recon', label: ['Conciliaciones', 'Reconciliation'], st: 'ok', re: /concilia|reconcil/,
      note: ['Conciliación mensual de prepagos contra devengamientos, con cuadre garantizado al centavo.', 'Monthly prepayment vs. accrual reconciliation, balanced to the cent.'], ev: [ev('conc', 1)] },
    { k: 'ap', label: ['Cuentas a pagar y pagos', 'Accounts payable and payments'], st: 'ok', re: /cuentas (a|por) pagar|accounts payable|\bap\b|proveedores|vendors?\b|suppliers?|\bpagos?\b|payments?|invoic|factura/,
      note: ['Validación factura por factura antes de liberar un lote de pagos.', 'Invoice-by-invoice validation before a payment batch is released.'], ev: [ev('batch', 0)] },
    { k: 'acct', label: ['Contabilidad y cierre', 'Accounting and close'], st: 'ok', re: /contab|accounting|devengam|accrual|prepag|prepaid|cierre|month.end|closing|\bclose\b|finanz|financ/,
      note: ['Trabajo en operaciones financieras; el software sale de ahí.', 'I work in financial operations; the software comes from there.'], ev: [ev('conc', 0), ev('split', 1)] },
    { k: 'auto', label: ['Automatización de procesos', 'Process automation'], st: 'ok', re: /automatiz|automat|\brpa\b|procesos? manual|manual (process|work|task)|eficien|efficien|optimiz|mejora continua|continuous improvement/,
      note: ['Un trabajo de 8 a 10 horas pasó a 90 segundos.', 'An 8 to 10 hour job now takes 90 seconds.'], ev: [ev('split', 0), ev('sched', 0)] },
    { k: 'bi', label: ['Power BI / Tableau', 'Power BI / Tableau'], st: 'partial', re: /power ?bi|tableau|looker|qlik/,
      note: ['No los uso en estos proyectos: los tableros los armo en código (React, Recharts), conectados a los datos.', 'Not in these projects: I build dashboards in code (React, Recharts), wired to the data.'], ev: [ev('gantt', 0), ev('batch', 0)] },
    { k: 'data', label: ['Datos, reportes y tableros', 'Data, reporting and dashboards'], st: 'ok', re: /analisis de datos|data analy|analytics|reporting|reportes?\b|reports?\b|dashboards?|tableros?|\bkpis?\b|metricas|metrics|visualiz|estadistic|statistic/,
      note: ['Tableros de control y estadísticas sobre datos reales.', 'Control dashboards and statistics over real data.'], ev: [ev('gantt', 0), ev('music', 0)] },
    { k: 'sql', label: ['SQL y bases de datos', 'SQL and databases'], st: 'ok', re: /\bsql\b|bases? de datos|databases?|queries|consultas|nosql|firestore|postgres|mysql/,
      note: ['SQL por ODBC contra el sistema contable; Firestore e IndexedDB en las apps.', 'SQL over ODBC against the accounting system; Firestore and IndexedDB in the apps.'], ev: [ev('batch', 0), ev('vault', 0)] },
    { k: 'erp', label: ['ERP (SAP, Oracle, NetSuite…)', 'ERP (SAP, Oracle, NetSuite…)'], st: 'partial', re: /\bsap\b|\berp\b|netsuite|oracle (ebs|financials|fusion)|dynamics|quickbooks|xero|jd ?edwards/,
      note: ['Las herramientas leen y validan exportaciones del sistema contable. El nombre del sistema queda afuera por confidencialidad.', 'The tools read and validate exports from the accounting system. Which system stays out for confidentiality.'], ev: [ev('batch', 0), ev('split', 1)] },
    { k: 'py', label: ['Python', 'Python'], st: 'ok', re: /python|pandas|pytest|scripting/,
      note: ['Apps de escritorio publicadas, con tests.', 'Shipped desktop apps, with tests.'], ev: [ev('invisi', 0), ev('down', 1)] },
    { k: 'react', label: ['React', 'React'], st: 'ok', re: /react/,
      note: ['React 19 en producción.', 'React 19 in production.'], ev: [ev('vault', 0), ev('iee', 0)] },
    { k: 'ts', label: ['JavaScript / TypeScript', 'JavaScript / TypeScript'], st: 'ok', re: /javascript|typescript|\bjs\b|\bts\b|node\.?js|vite/,
      note: ['La mayoría de los proyectos, sin framework o con React + TypeScript + Vite.', 'Most of the projects, framework-free or React + TypeScript + Vite.'], ev: [ev('iee', 0), ev('conc', 0)] },
    { k: 'fe', label: ['Frontend y web', 'Frontend and web'], st: 'ok', re: /front.?end|\bhtml\b|\bcss\b|\bweb\b|responsive|pwa/,
      note: ['Interfaces web completas, incluido este portfolio, sin build.', 'Complete web interfaces, this portfolio included, with no build.'], ev: [ev('kit', 0), ev('iee', 0)] },
    { k: 'ng', label: ['Angular / Vue', 'Angular / Vue'], st: 'partial', re: /angular|\bvue\b|svelte/,
      note: ['No en estos proyectos; trabajo con React y JavaScript sin framework.', 'Not in these projects; I work with React and framework-free JavaScript.'], ev: [ev('vault', 0)] },
    { k: 'ai', label: ['IA y LLMs', 'AI and LLMs'], st: 'ok', re: /\bia\b|\bai\b|inteligencia artificial|artificial intelligence|\bllms?\b|\bgpt|gemini|claude|openai|anthropic|machine learning|\bml\b|genai|generativ|prompt/,
      note: ['IA aplicada en producción: etiquetado automático y extracción estructurada de PDF.', 'AI in production: auto-tagging and structured extraction from PDF.'], ev: [ev('vault', 0), ev('portal', 0)] },
    { k: 'rag', label: ['RAG y embeddings', 'RAG and embeddings'], st: 'ok', re: /\brag\b|embedding|vector|semantic|semantica|retrieval/,
      note: ['Búsqueda por significado y preguntas sobre tus propias notas.', 'Search by meaning and questions over your own notes.'], ev: [ev('vault', 0)] },
    { k: 'agents', label: ['Agentes de IA', 'AI agents'], st: 'ok', re: /agentes?\b|agents?\b|agentic|claude code|copilot|cursor/,
      note: ['Construyo dirigiendo agentes: defino arquitectura y criterios, reviso y pruebo.', 'I build by directing agents: I set architecture and criteria, review and test.'], ev: [METHOD] },
    { k: 'api', label: ['APIs e integraciones', 'APIs and integrations'], st: 'ok', re: /\bapis?\b|backend|back.end|restful|rest api|api rest|fastapi|endpoints?|integracion|integration|webhooks?/,
      note: ['Backend propio en FastAPI y consumo de APIs externas.', 'My own FastAPI backend, plus external APIs.'], ev: [ev('down', 1), ev('zap', 1)] },
    { k: 'cloud', label: ['Nube (Firebase / Google Cloud)', 'Cloud (Firebase / Google Cloud)'], st: 'ok', re: /cloud|\bnube\b|firebase|\bgcp\b|serverless/,
      note: ['Auth, Firestore, Cloud Functions, Storage y reglas de seguridad.', 'Auth, Firestore, Cloud Functions, Storage and security rules.'], ev: [ev('vault', 0), ev('portal', 2)] },
    { k: 'aws', label: ['AWS / Azure', 'AWS / Azure'], st: 'partial', re: /\baws\b|amazon web|azure|lambda functions/,
      note: ['No en estos proyectos. Sí Firebase / Google Cloud y Oracle Cloud con Docker.', 'Not in these projects. Firebase / Google Cloud and Oracle Cloud with Docker, yes.'], ev: [ev('down', 0)] },
    { k: 'ops', label: ['Docker y CI/CD', 'Docker and CI/CD'], st: 'ok', re: /docker|contenedor|container|ci\/cd|ci-cd|\bci\b|github actions|devops|despliegue|deploy/,
      note: ['Auto-hospedado con Docker y Caddy; builds y publicación con GitHub Actions.', 'Self-hosted with Docker and Caddy; builds and releases with GitHub Actions.'], ev: [ev('down', 0), ev('invisi', 0)] },
    { k: 'k8s', label: ['Kubernetes / Terraform', 'Kubernetes / Terraform'], st: 'gap', re: /kubernetes|\bk8s\b|terraform|ansible/,
      note: ['No lo tengo. Lo más cercano: un servicio en Docker con Caddy, en capas gratuitas.', "I don't have it. Closest: a Docker service with Caddy on free tiers."], ev: [ev('down', 0)] },
    { k: 'test', label: ['Testing y calidad', 'Testing and quality'], st: 'ok', re: /\btesting|\btests?\b|\bqa\b|calidad|quality|validaci|validat|tdd/,
      note: ['166 tests en una app; validadores que frenan un entregable si no cuadra.', '166 tests in one app; validators that stop a deliverable if it doesn\'t balance.'], ev: [ev('invisi', 0), ev('conc', 1)] },
    { k: 'sec', label: ['Controles, seguridad y privacidad', 'Controls, security and privacy'], st: 'ok', re: /segurid|security|privac|gdpr|permisos|permissions|\bauth|compliance|cumplimiento|control(es)? interno|internal control|auditor|audit|\bsox\b|controles|controls/,
      note: ['Permisos por nivel, listas blancas y procesamiento local: lo que no sale del equipo no se filtra.', "Tiered permissions, allow-lists and local processing: what never leaves the device can't leak."], ev: [ev('portal', 0), ev('kit', 2)] },
    { k: 'docs', label: ['Documentación y usuarios de negocio', 'Documentation and business users'], st: 'ok', re: /documentaci|documentation|capacita|training|stakeholders?|usuarios? (de negocio|finales|no tecnicos)|business users|end users|non.technical|no tecnic|comunicaci|communicat|cross.functional|transversal/,
      note: ['Manuales con buscador e instaladores sin permisos de administrador, usados por ~20 puestos.', 'Searchable manuals and installers with no admin rights, used by ~20 workstations.'], ev: [ev('batch', 2), ev('down', 2)] },
    { k: 'desk', label: ['Apps de escritorio / Windows', 'Desktop / Windows apps'], st: 'ok', re: /escritorio|desktop|windows|win32|instalador|installer/,
      note: ['Dos apps de Windows publicadas, con instalador y MSIX.', 'Two published Windows apps, with installer and MSIX.'], ev: [ev('invisi', 2), ev('hand', 0)] },
    { k: 'oper', label: ['Operaciones y planificación', 'Operations and planning'], st: 'ok', re: /operaciones|operations|logistic|viajes|travel|turismo|planificaci|planning|scheduling|asignaci/,
      note: ['Asignación de recursos para una temporada completa, con detección de conflictos.', 'Resource assignment for a whole season, with conflict detection.'], ev: [ev('sched', 1), ev('gantt', 0)] },
    { k: 'pdf', label: ['Documentos y PDF', 'Documents and PDF'], st: 'ok', re: /\bpdfs?\b|documentos|document processing|\bocr\b|extraccion|extraction|parsing/,
      note: ['Extracción con IA de una agenda desde PDF; unir y comprimir PDFs en el navegador.', 'AI extraction of an agenda from PDF; merging and compressing PDFs in the browser.'], ev: [ev('portal', 1), ev('kit', 0)] },
    { k: 'ui', label: ['UI, gráficos y animación', 'UI, graphics and animation'], st: 'ok', re: /\bui\b|\bux\b|interfaz|interface|diseno|design|animaci|animation|canvas|\bsvg\b|grafic|graphics|creativ/,
      note: ['Canvas, SVG procedural y audio generativo, todo dibujado por código.', 'Canvas, procedural SVG and generative audio, all drawn in code.'], ev: [ev('color', 0), ev('fashion', 1)] },
    { k: 'mobile', label: ['Mobile', 'Mobile'], st: 'partial', re: /mobile|\bmovil|\bios\b|android|react native|flutter|\bapps? mobile/,
      note: ['Sin apps nativas; sí PWAs y webs responsive que se usan desde el teléfono.', 'No native apps; PWAs and responsive web used from the phone, yes.'], ev: [ev('vault', 0)] },
    { k: 'own', label: ['Autonomía, de punta a punta', 'Ownership, end to end'], st: 'ok', re: /autonom|ownership|end.to.end|punta a punta|proactiv|self.starter|iniciativa|initiative|independ/,
      note: ['Proyectos que nadie pidió, del problema a producción. Tres son open source.', 'Projects nobody asked for, from problem to production. Three are open source.'], ev: [ev('invisi', 0), ev('down', 0)] },
    { k: 'lead', label: ['Liderazgo de equipo', 'Team leadership'], st: 'partial', re: /liderazgo|leadership|lider de equipo|team lead|people manag|gestion de equipo|mentor/,
      note: ['Dirijo agentes de IA como equipo de desarrollo. La gestión de personas no aparece en estos proyectos.', 'I direct AI agents as a development team. People management is not shown in these projects.'], ev: [METHOD] },
    { k: 'en', label: ['Inglés', 'English'], st: 'ok', re: /ingles|english|bilingu/,
      note: ['Todo este portfolio está en inglés y español.', 'This whole portfolio is in English and Spanish.'], ev: [] },
    { k: 'langs', label: ['Java / C# / Go / PHP', 'Java / C# / Go / PHP'], st: 'gap', re: /\bjava\b|c#|\.net\b|golang|\bphp\b|kotlin|\bswift\b|\bruby\b|\bscala\b/,
      note: ['No es mi stack: trabajo en Python y JavaScript / TypeScript.', 'Not my stack: I work in Python and JavaScript / TypeScript.'], ev: [] },
    { k: 'ml', label: ['Modelos propios / ciencia de datos', 'Custom models / data science'], st: 'partial', re: /data scien|ciencia de datos|tensorflow|pytorch|scikit|deep learning|entrenar modelos|train(ing)? models/,
      note: ['Uso modelos (TensorFlow.js en el navegador, embeddings), no los entreno desde cero.', "I use models (TensorFlow.js in the browser, embeddings); I don't train them from scratch."], ev: [ev('vault', 0)] }
  ];

  const PRESETS = {
    fin: [
      'Analista de Procesos Financieros – Cuentas a Pagar\n\nBuscamos una persona para el equipo de Cuentas a Pagar.\n\nRequisitos:\n• Excel avanzado (fórmulas complejas, macros).\n• Experiencia en conciliaciones contables y cierre mensual.\n• Conocimiento de SAP.\n• SQL deseable.\n• Foco en automatización de procesos manuales.\n• Manejo de Power BI.\n• Inglés intermedio.',
      'Financial Process Analyst – Accounts Payable\n\nWe are looking for someone to join our Accounts Payable team.\n\nRequirements:\n• Advanced Excel (complex formulas, macros).\n• Experience with account reconciliation and month-end close.\n• SAP knowledge.\n• SQL a plus.\n• Focus on automating manual processes.\n• Power BI.\n• Fluent English.'
    ],
    ai: [
      'AI Automation Engineer\n\nVas a construir flujos con LLMs y herramientas internas para equipos de negocio.\n\n• Python y TypeScript.\n• Experiencia con RAG, embeddings y prompt engineering.\n• APIs REST e integraciones con sistemas existentes.\n• Docker y CI/CD.\n• AWS.\n• Kubernetes es un plus.\n• Muy buena documentación y comunicación con usuarios no técnicos.',
      'AI Automation Engineer\n\nYou will build LLM-powered workflows and internal tools for business teams.\n\n• Python and TypeScript.\n• Experience with RAG, embeddings and prompt engineering.\n• REST APIs and integrations with existing systems.\n• Docker and CI/CD.\n• AWS.\n• Kubernetes is a plus.\n• Strong documentation and communication with non-technical users.'
    ],
    fe: [
      'Frontend Developer\n\n• React, TypeScript y Vite.\n• Experiencia con Firebase.\n• Testing automatizado.\n• Ojo para el diseño de UI y las animaciones.\n• Angular es un plus.\n• Experiencia en mobile, deseable.\n• Autonomía para llevar features de punta a punta.',
      'Frontend Developer\n\n• React, TypeScript and Vite.\n• Firebase experience.\n• Automated testing.\n• An eye for UI design and animation.\n• Angular is a plus.\n• Mobile experience, nice to have.\n• Ownership to take features end to end.'
    ]
  };

  const STATUS = {
    ok: { mark: '✓', name: ['Conciliado', 'Matched'] },
    partial: { mark: '≈', name: ['Parcial', 'Partial'] },
    gap: { mark: '✗', name: ['Sin evidencia', 'No evidence'] }
  };

  /* Normaliza sin cambiar el largo, para poder recortar la cita del texto original. */
  const norm = (s) => [...s].map((c) => c.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')[0] || c).join('');

  function quote(src, idx, len) {
    const W = /[\p{L}\p{N}#+]/u;
    while (idx > 0 && W.test(src[idx - 1])) { idx--; len++; }
    while (idx + len < src.length && W.test(src[idx + len])) len++;
    const stops = /[\n.;•·|]/;
    let a = idx, b = idx + len;
    while (a > 0 && !stops.test(src[a - 1]) && idx - a < 70) a--;
    while (b < src.length && !stops.test(src[b]) && b - idx < 90) b++;
    const pre = src.slice(a, idx).replace(/^[\s\-–—:,*]+/, ''), hit = src.slice(idx, idx + len), post = src.slice(idx + len, b).replace(/[\s,:]+$/, '');
    return `${a > 0 && !stops.test(src[a - 1]) ? '…' : ''}${html(pre)}<mark>${html(hit)}</mark>${html(post)}${b < src.length && !stops.test(src[b]) ? '…' : ''}`;
  }

  function reconcile(text) {
    const n = norm(text);
    const rows = [];
    for (const r of RULES) {
      const m = r.re.exec(n);
      if (m) rows.push({ r, at: m.index, q: quote(text, m.index, m[0].length) });
    }
    return rows.sort((a, b) => a.at - b.at);
  }

  function evidenceHTML(e) {
    if (e.href) return `<a class="ev" href="${e.href}"><b>${T(e.name)}</b></a>`;
    const p = P[e.id]; if (!p) return '';
    const f = p.facts && p.facts[e.fact];
    const fact = f ? `${Array.isArray(f[0]) ? T(f[0]) : f[0]} ${T(f[1])}` : '';
    return `<a class="ev" href="#p-${e.id}" data-p="${e.id}"><b>${T(p.name)}</b>${fact ? `<i>${html(fact)}</i>` : ''}</a>`;
  }

  const out = $('#matchOut'), jd = $('#jd'), runBtn = $('#runMatch'), count = $('#jdCount');
  if (!out || !jd) return;
  let last = null, timers = [];

  function empty() {
    out.classList.remove('has');
    out.innerHTML = `<div class="m-empty">
      <div class="m-ghost" aria-hidden="true">${'<i></i>'.repeat(5)}</div>
      <p>${T(['Esperando una búsqueda. Cada requisito va a aparecer acá, con el proyecto que lo prueba.', 'Waiting for a job description. Each requirement will show up here, with the project that proves it.'])}</p>
    </div>`;
  }

  function summaryText(rows) {
    const lines = rows.map(({ r }) => {
      const where = r.ev.map((e) => (e.href ? T(e.name) : P[e.id] && T(P[e.id].name))).filter(Boolean).join(', ');
      return `${STATUS[r.st].mark} ${T(r.label)}${where ? ` — ${where}` : ''}`;
    });
    const ok = rows.filter((x) => x.r.st === 'ok').length;
    return T(['Hola Nicolás, concilié una búsqueda con tu portfolio:', 'Hi Nicolás, I reconciled an opening against your portfolio:']) + '\n\n' + lines.join('\n') +
      '\n\n' + T([`Conciliados: ${ok} de ${rows.length}.`, `Matched: ${ok} of ${rows.length}.`]) + '\n';
  }

  function render(rows, animate) {
    timers.forEach(clearTimeout); timers = [];
    out.classList.add('has');
    if (!rows.length) {
      out.innerHTML = `<div class="m-empty"><p>${T(['No reconocí requisitos en ese texto. Probá pegando el aviso completo, con la lista de requisitos.', "I couldn't find requirements in that text. Try pasting the full posting, with its list of requirements."])}</p></div>`;
      return;
    }
    const c = { ok: 0, partial: 0, gap: 0 }; rows.forEach((x) => c[x.r.st]++);
    const total = rows.length, matched = c.ok + c.partial;
    const pct = (k) => (100 * c[k] / total).toFixed(2) + '%';
    const verdict = c.ok / total >= 0.75 ? ['Encaje fuerte. Hablemos.', 'Strong fit. Let\'s talk.']
      : matched / total >= 0.6 ? ['Buen encaje, con diferencias a la vista.', 'Good fit, with the differences in plain sight.']
      : ['Encaje parcial. Igual puede valer una charla.', 'Partial fit. A conversation might still be worth it.'];

    out.innerHTML = `
      <div class="m-sum">
        <div class="m-score"><b><span id="mNum">${animate ? 0 : c.ok}</span><small>/${total}</small></b>
          <span>${T(['requisitos conciliados', 'requirements matched'])}</span></div>
        <div class="m-side">
          <p class="m-verdict">${T(verdict)}</p>
          <div class="m-bar" role="img" aria-label="${c.ok} ${T(STATUS.ok.name)}, ${c.partial} ${T(STATUS.partial.name)}, ${c.gap} ${T(STATUS.gap.name)}"><i class="st-ok" style="--w:${pct('ok')}"></i><i class="st-partial" style="--w:${pct('partial')}"></i><i class="st-gap" style="--w:${pct('gap')}"></i></div>
          <p class="m-legend"><span class="st-ok">${c.ok} ${T(c.ok === 1 ? ['conciliado', 'matched'] : ['conciliados', 'matched'])}</span><span class="st-partial">${c.partial} ${T(c.partial === 1 ? ['parcial', 'partial'] : ['parciales', 'partial'])}</span><span class="st-gap">${c.gap} ${T(['sin evidencia', 'no evidence'])}</span></p>
        </div>
      </div>
      <ol class="m-rows">${rows.map(({ r, q }, i) => `
        <li class="lr st-${r.st}${animate ? ' pre' : ''}" style="--i:${i}">
          <span class="lr-mark" title="${T(STATUS[r.st].name)}" aria-label="${T(STATUS[r.st].name)}">${STATUS[r.st].mark}</span>
          <div class="lr-body">
            <div class="lr-top"><b>${T(r.label)}</b><span class="lr-st">${T(STATUS[r.st].name)}</span></div>
            <p class="lr-q"><span>${T(['Tu búsqueda:', 'Your posting:'])}</span> ${q}</p>
            <p class="lr-note">${T(r.note)}</p>
            ${r.ev.length ? `<div class="lr-ev">${r.ev.map(evidenceHTML).join('')}</div>` : ''}
          </div>
        </li>`).join('')}
      </ol>
      <p class="m-honest">${T(['Las diferencias quedan a la vista a propósito: un conciliador que las esconde no sirve.', 'The differences stay visible on purpose: a reconciler that hides them is useless.'])}</p>
      <div class="m-cta">
        <a class="btn primary" id="mMail" href="#">${T(['Mandame esta conciliación', 'Send me this reconciliation'])}</a>
        <button class="btn" id="mCopy" type="button">${T(['Copiar resumen', 'Copy summary'])}</button>
      </div>`;

    const body = summaryText(rows);
    $('#mMail').href = `mailto:nico.palermo@gmail.com?subject=${encodeURIComponent(T(['Tu búsqueda, conciliada', 'Your opening, reconciled']))}&body=${encodeURIComponent(body)}`;
    $('#mCopy').addEventListener('click', async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(body); b.textContent = T(['Copiado ✓', 'Copied ✓']); } catch (err) { b.textContent = T(['No se pudo copiar', "Couldn't copy"]); }
      setTimeout(() => { b.textContent = T(['Copiar resumen', 'Copy summary']); }, 2000);
    });

    if (animate) {
      const items = [...out.querySelectorAll('.lr')], num = $('#mNum'); let n = 0;
      items.forEach((li, i) => timers.push(setTimeout(() => {
        li.classList.remove('pre');
        if (li.classList.contains('st-ok')) num.textContent = ++n;
      }, 160 + i * 140)));
    }
  }

  function run(animate = !REDUCED) {
    const text = jd.value.trim();
    if (!text) { jd.focus(); return; }
    last = reconcile(text);
    render(last, animate);
    try { if (typeof window.gtag === 'function') window.gtag('event', 'reconcile', { rows: last.length }); } catch (e) { /* sin analytics */ }
  }

  const updCount = () => { const n = jd.value.trim().length; count.textContent = n ? `${n.toLocaleString(L() ? 'en-US' : 'es-AR')} ${T(['caracteres', 'characters'])}` : ''; };
  const placeholder = () => { jd.placeholder = L() ? jd.dataset.phEn : 'Pegá acá el aviso completo…'; };

  runBtn.addEventListener('click', () => run());
  jd.addEventListener('input', updCount);
  jd.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  jd.addEventListener('paste', () => setTimeout(() => { updCount(); if (jd.value.trim().length > 60) run(); }, 0));
  document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    jd.value = T(PRESETS[b.dataset.preset]); updCount(); run();
    document.querySelectorAll('[data-preset]').forEach((x) => x.classList.toggle('on', x === b));
  }));

  document.addEventListener('langchange', () => {
    placeholder(); updCount();
    // Si el texto es uno de los ejemplos, se cambia por su versión en el otro idioma.
    for (const k in PRESETS) { if (PRESETS[k].includes(jd.value)) { jd.value = T(PRESETS[k]); updCount(); } }
    if (last) { last = reconcile(jd.value.trim()); render(last, false); } else empty();
  });

  /* Al saltar a un proyecto desde la conciliación: lo resalta y ofrece volver. */
  const back = $('#matchBack');
  out.addEventListener('click', (e) => {
    const a = e.target.closest('a.ev'); if (!a) return;
    const target = document.querySelector(a.getAttribute('href')); if (!target) return;
    target.classList.remove('m-flash'); void target.offsetWidth; target.classList.add('m-flash');
    if (back) back.hidden = false;
  });
  if (back) {
    back.addEventListener('click', () => { setTimeout(() => { back.hidden = true; }, 50); });
    const sec = $('#busqueda');
    new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) back.hidden = true; }), { threshold: 0.25 }).observe(sec);
  }

  placeholder();
  empty();
})();
