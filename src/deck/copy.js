/**
 * Every word the tape deck shows that isn't project content: one place to edit copy without touching layout or code.
 * Project titles, summaries and pictures live in src/content.js and /admin. Voice and rules: docs/BRAND.md.
 */
export const EMAIL = 'vickhal10@gmail.com';
export const TEL = '+27 73 482 7221';
export const BASED = 'South Africa · SAST';
export const SERVICE = { ux: 'UX/UI design', gd: 'Graphic design', mo: 'Motion & 3D', xp: 'Experimental' };

/* each tape's heading: short, plain, and worth reading (a new tape without one uses its summary's first sentence) */
export const HEADS = {
  'plug-our-potholes': 'A road repair app run by the people who drive on the roads',
  'fleet-receiving': 'Every truck offload tracked, so bottlenecks have nowhere to hide',
  'a-journey-with-kal': 'Two rare conditions, drawn funny enough to share',
  'a-noobs-guide-to-building-a-pc': 'The parts of a PC, explained for Grade 7s',
  'imvelo-care': 'A brand for a spa that comes to your door',
  'takkie-wash-squeaky-kleen': 'Two cleaning brands, finally easy to tell apart',
  'clover-festive-display': 'A festive in-store display with a car up for grabs',
  'pulse-hybrid-inverter': 'Packaging that sells an inverter without a salesperson',
  'saddler-repositioning': 'From white label to fashion label',
  'retro-grade': 'Fifty years of gaming, printed on T-shirts',
  'jonsson-workwear-siyapusha': 'Taking a workwear brand into lifestyle shoes',
  'yoh-in-motion': 'One word, animated to land like a punchline',
  'retro-grade-pixel-art': 'Every pixel placed by hand',
  'vr-17-portfolio-synth': 'My portfolio, as a synth you can play',
};
/* the one word on each tape's box. The full name and the summary sit in the details under the tape.
   A new tape without one here uses an admin "tape" field if it has one, else the first word of its title */
export const NAMES = {
  'plug-our-potholes': 'Potholes',
  'fleet-receiving': 'Fleet',
  'a-journey-with-kal': 'Kal',
  'a-noobs-guide-to-building-a-pc': 'PC',
  'imvelo-care': 'iMvelo',
  'takkie-wash-squeaky-kleen': 'Takkie',
  'clover-festive-display': 'Clover',
  'pulse-hybrid-inverter': 'Pulse',
  'saddler-repositioning': 'Saddler',
  'retro-grade': 'Retrograde',
  'jonsson-workwear-siyapusha': 'Siyapusha',
  'yoh-in-motion': 'Yoh!',
  'retro-grade-pixel-art': 'Pixels',
  'vr-17-portfolio-synth': 'Synth',
};
/* the Contact page */
export const CONTACT = {
  label: '[Contact]',
  heading: 'Got a job, a project or a question? Tell me.',
  fields: { name: '[Name]', email: '[Email]', about: "[It's about]", message: '[Message]' },
  about: ['A job', 'A project', 'Just a chat'], // keep in step with ABOUT in netlify/lib/guard.mts
  send: 'Send[↗]',
  sending: 'Sending…',
  sent: 'Sent. Thanks, I’ll get back to you.',
  failed: 'That didn’t send. Email me at {email} instead.',
  missing: (field) => `Add your ${field}, please.`,
  badEmail: 'That email address looks off.',
  privacy: 'Your message is kept privately so I can reply. No cookies, no tracking you across sites.',
  info: {
    email: '[Email]',
    copy: '[Copy]',
    copied: '[Copied]',
    cell: '[Cell]',
    socials: '[Socials]',
    based: '[Based in]',
  },
};
