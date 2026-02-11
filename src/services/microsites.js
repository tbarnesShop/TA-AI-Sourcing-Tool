// Candidate microsites via quick.site

export async function createCandidateMicrosite(candidate, role, teamInfo) {
  if (typeof quick === 'undefined' || !quick.site) throw new Error('Microsites require Quick platform');

  const slug = `candidate-${candidate.id || Date.now().toString(36)}`;
  const html = buildMicrositeHtml(candidate, role, teamInfo);
  const file = new File([new Blob([html], { type: 'text/html' })], 'index.html');

  const result = await quick.site.create(slug, [file], { force: true });
  return { ...result, slug, url: `https://${slug}.quick.shopify.io` };
}

function buildMicrositeHtml(candidate, role, teamInfo) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>${role.title} at Shopify</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:Inter,system-ui,sans-serif;background:#f8fafb;color:#1a1a2e}
    .hero{background:linear-gradient(135deg,#004C3F,#008060);color:#fff;padding:80px 40px;text-align:center}
    .hero h1{font-size:2.5rem;margin-bottom:12px}
    .hero p{font-size:1.2rem;opacity:0.9}
    .content{max-width:720px;margin:0 auto;padding:60px 24px}
    .card{background:#fff;border-radius:16px;padding:32px;margin-bottom:24px;box-shadow:0 1px 3px rgba(0,0,0,0.08)}
    .card h2{font-size:1.3rem;margin-bottom:16px;color:#004C3F}
    .card p{line-height:1.7;color:#444}
    .tag{display:inline-block;background:#e6f3ef;color:#008060;padding:4px 12px;border-radius:99px;font-size:0.85rem;margin:4px}
    .cta{display:inline-block;background:#008060;color:#fff;padding:14px 32px;border-radius:12px;text-decoration:none;font-weight:600;font-size:1.1rem;margin-top:24px}
    .cta:hover{background:#006B50}
  </style>
</head>
<body>
  <div class="hero">
    <h1>${role.title} at Shopify</h1>
    <p>Hi ${candidate.name || 'there'}! We think you'd be an amazing fit.</p>
  </div>
  <div class="content">
    <div class="card">
      <h2>About the Role</h2>
      <p>${role.description || 'Join Shopify and help build the future of commerce. We are looking for talented individuals who are passionate about technology and making an impact.'}</p>
    </div>
    ${teamInfo ? `<div class="card"><h2>About the Team</h2><p>${teamInfo}</p></div>` : ''}
    <div class="card">
      <h2>Why Shopify?</h2>
      <p>We're building commerce infrastructure that powers millions of businesses worldwide. Our engineering culture values autonomy, impact, and continuous learning.</p>
      <div style="margin-top:16px">
        ${(role.tags || ['Remote-first', 'High Impact', 'Growth']).map(t => `<span class="tag">${t}</span>`).join('')}
      </div>
    </div>
    <div style="text-align:center;padding:40px 0">
      <a class="cta" href="mailto:recruiting@shopify.com?subject=Interest in ${encodeURIComponent(role.title)} role">I'm Interested!</a>
    </div>
  </div>
</body>
</html>`;
}

export async function getMicrositeInfo(slug) {
  if (typeof quick === 'undefined' || !quick.site) return null;
  return quick.site.get(slug);
}

export async function deleteMicrosite(slug) {
  if (typeof quick === 'undefined' || !quick.site) return;
  return quick.site.delete(slug, { confirm: true });
}
