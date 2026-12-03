const fs = require('fs');

async function main() {
  const res = await fetch('https://kararmatab370.vercel.app/assets/index-CrMUvBr7.js');
  const js = await res.text();

  // Find all string literals (both single and double quoted)
  const doubleMatches = js.match(/"([^"\\]{4,80})"/g) || [];
  const singleMatches = js.match(/'([^'\\]{4,80})'/g) || [];
  const all = [...doubleMatches, ...singleMatches].map(s => s.slice(1, -1));

  const unique = [...new Set(all)];
  
  // Find section-like or feature-like texts
  const sectionKeywords = [
    'hero', 'banner', 'category', 'deal', 'flash', 'basket', 'remedy',
    'review', 'testimonial', 'faq', 'support', 'trust', 'consult',
    'hakeem', 'doctor', 'quiz', 'wellness', 'blog', 'video', 'delivery',
    'shipping', 'discount', 'coupon', 'prescription', 'track', 'whatsapp',
    'instagram', 'youtube', 'tiktok', 'feature', 'natural', 'pure',
    'shilajit', 'herbal', 'guarantee', 'certif', 'patient', 'appointment'
  ];

  const matched = unique.filter(s => {
    const lower = s.toLowerCase();
    return sectionKeywords.some(k => lower.includes(k)) && !s.includes(';') && !s.includes('{');
  });

  console.log('=== MATCHED SECTIONS / TEXTS (' + matched.length + ') ===');
  console.log(JSON.stringify(matched, null, 2));

  // Let us also check CSS file
  const cssRes = await fetch('https://kararmatab370.vercel.app/assets/index-CWCnY0nz.css');
  const css = await cssRes.text();

  const keyframeMatches = css.match(/@keyframes\s+([a-zA-Z0-9_-]+)/g) || [];
  console.log('=== KEYFRAMES IN CSS ===');
  console.log(keyframeMatches);

  const customClasses = css.match(/\.[a-zA-Z0-9_-]{4,30}/g) || [];
  const interestingClasses = [...new Set(customClasses)].filter(c => 
    !c.startsWith('.text-') && !c.startsWith('.bg-') && !c.startsWith('.p-') && 
    !c.startsWith('.m-') && !c.startsWith('.w-') && !c.startsWith('.h-') &&
    !c.startsWith('.flex') && !c.startsWith('.grid') && !c.startsWith('.border') &&
    !c.startsWith('.rounded') && !c.startsWith('.opacity') && !c.startsWith('.dark')
  );
  console.log('=== CUSTOM CLASSES IN CSS ===');
  console.log(interestingClasses.slice(0, 50));
}

main().catch(console.error);
