// Locked In: Singapore — emails a player when someone sends them a gift.
// Paste into Supabase: Edge Functions > Deploy a new function > Via Editor, name it "gift-email",
// and turn OFF "Verify JWT" for it. A Database Webhook on the gift_log table calls it (see supabase/gift-emails.sql).
// It never trusts what the call says: it reads the gift back from gift_log and sends at most one email per gift.
// Secrets needed: RESEND_API_KEY. Optional: EMAIL_FROM (default "Locked In: Singapore <gifts@lockedinsg.com>"), GAME_URL.
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SERVICE_KEY') ?? '');
const KEY = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM = Deno.env.get('EMAIL_FROM') || 'Locked In: Singapore <gifts@lockedinsg.com>';
const GAME = (Deno.env.get('GAME_URL') || 'https://lockedinsg.com').replace(/\/+$/, '');
const PER_DAY = 5; // at most this many gift emails to one player in 24 hours, so nobody gets flooded
const ITEM_NAMES: Record<string, string> = {"pc1":"Lion City Cap","pc2":"Artsy Beret","pc3":"Hawker Bucket Hat","pc4":"Royal Crown","pc5":"Orchid Crown","pc6":"Magic Top Hat","pc7":"Party Cone","pc8":"Beach Sun Hat","pc9":"Kopitiam Chef Hat","pc10":"Cosy Beanie","pc11":"Sunflower Sun Hat","pc12":"Kitty Ear Beanie","pc13":"Froggy Bucket Hat","pc14":"Strawberry Beret","pc15":"Captain's Cap","pc16":"Angel Halo","pc17":"Cloud Hat","pc18":"Bunny Ears","pc19":"Propeller Cap","pc20":"Starlight Tiara","pc21":"Santa Hat","pc22":"Sakura Crown","pc23":"UFO Hat","pe1":"Bookworm Specs","pe2":"Heart Shades","pe3":"Star Shades","pe4":"Pilot Shades","pe5":"Fancy Monocle","pe6":"Swim Goggles","pe7":"Cyber Visor","pe8":"Cat-eye Glasses","pe9":"Pirate Patch","pe10":"Cinema 3D Glasses","pe11":"Sunflower Shades","pe12":"Round Gold Specs","pe13":"Kitty Ear Glasses","pe14":"Diamond Shades","pe15":"Snorkel Mask","pe16":"Ski Goggles","pe17":"Nerd Glasses","pe18":"Butterfly Glasses","pe19":"Rainbow Shield Shades","pe20":"Sleepy Eye Mask","pe21":"Snowflake Specs","pe22":"Sakura Shades","pe23":"UFO Goggles","pm1":"Swirl Lollipop","pm2":"Baby Dummy","pm3":"Gentle Moustache","pm4":"Bubble Gum","pm5":"Golden Fish Snack","pm6":"Cute Face Mask","pm7":"Kissy Lips","pm8":"Little Fangs","pm9":"Rose Stem","pm10":"Party Blower","pm11":"Sunflower Stem","pm12":"Fish Bone","pm13":"Cotton Candy","pm14":"Blep Tongue","pm15":"Coach Whistle","pm16":"Bubble Wand","pm17":"Satay Stick","pm18":"Lucky Coin","pm19":"Duck Beak","pm20":"Heart Lollipop","pm21":"Candy Cane","pm22":"Sakura Branch","pm23":"Mini UFO Lolly","pb1":"Classic Stripe Bolster","pb2":"Polka Pink Bolster","pb3":"Kaya Toast Bolster","pb4":"Durian Bolster","pb5":"Ondeh Ondeh Bolster","pb6":"Pastel Rainbow Bolster","pb7":"Starry Night Bolster","pb8":"Cloud Bolster","pb9":"Love Bolster","pb10":"Kueh Lapis Bolster","pb11":"Sunflower Bolster","pb12":"Watermelon Bolster","pb13":"Gingham Picnic Bolster","pb14":"Pandan Roll Bolster","pb15":"Golden Fish Bolster","pb16":"Dino Bolster","pb17":"Galaxy Bolster","pb18":"Leopard Bolster","pb19":"Mochi Bunny Bolster","pb20":"Bubble Bolster","pb21":"Gingerbread Bolster","pb22":"Sakura Bolster","pb23":"UFO Bolster","ps1":"Kampong Sneakers","ps2":"Rainy Day Boots","ps3":"Ballet Flats","ps4":"Beach Slippers","ps5":"Hi-top Kicks","ps6":"Bunny Slippers","ps7":"Roller Skates","ps8":"Cloud Walkers","ps9":"Rocket Boots","ps10":"Cowboy Boots","ps11":"Sunflower Sandals","ps12":"Frog Wellies","ps13":"Glitter Heels","ps14":"Rainbow Socks","ps15":"Court Sneakers","ps16":"Comfy Clogs","ps17":"Heart Slippers","ps18":"Moon Boots","ps19":"Light-up Sneakers","ps20":"Big Paw Slippers","ps21":"Elf Boots","ps22":"Sakura Slippers","ps23":"UFO Hover Shoes","pt1":"Striped Tee","pt2":"Hawaiian Shirt","pt3":"Cosy Knit Sweater","pt4":"Kopitiam Singlet","pt5":"Denim Jacket","pt6":"Kebaya Blouse","pt7":"Sailor Top","pt8":"Star Jersey","pt9":"Love Sweater","pt10":"Galaxy Hoodie","pt11":"Sunflower Tee","pt12":"Polo Shirt","pt13":"Denim Overalls","pt14":"Leopard Jacket","pt15":"Puffer Jacket","pt16":"Cheongsam Top","pt17":"Batik Shirt","pt18":"Rainbow Cardigan","pt19":"Super Kitty Cape","pt20":"Bubble Tea Hoodie","pt21":"Christmas Sweater","pt22":"Sakura Kimono Top","pt23":"Alien Space Suit","pp1":"Denim Shorts","pp2":"Tutu Skirt","pp3":"Plaid Skirt","pp4":"Batik Sarong","pp5":"Cargo Shorts","pp6":"Polka Bloomers","pp7":"School Pleated Skirt","pp8":"Rainbow Tutu","pp9":"Sparkle Skirt","pp10":"Petal Skirt","pp11":"Sunflower Skirt","pp12":"Gingham Skirt","pp13":"Leopard Skirt","pp14":"Comfy Joggers","pp15":"Mermaid Tail Skirt","pp16":"Hula Grass Skirt","pp17":"Cloud Skirt","pp18":"Starry Night Skirt","pp19":"Checkered Shorts","pp20":"Heart Bloomers","pp21":"Santa Skirt","pp22":"Sakura Skirt","pp23":"Space Cadet Skirt","pn1":"Pearl Necklace","pn2":"Golden Fish Pendant","pn3":"Heart Locket","pn4":"Star Pendant","pn5":"Gold Medal","pn6":"Seashell Necklace","pn7":"Flower Lei","pn8":"Candy Necklace","pn9":"Moon Charm","pn10":"Paw Charm","pn11":"Sunflower Pendant","pn12":"Bell Collar","pn13":"Bow Tie","pn14":"Chunky Gold Chain","pn15":"Lucky Clover","pn16":"Rainbow Beads","pn17":"Daisy Chain","pn18":"Cosy Scarf","pn19":"Crystal Heart","pn20":"Bubble Necklace","pn21":"Fairy Light Necklace","pn22":"Sakura Necklace","pn23":"UFO Pendant","pr1":"Gold Hoops","pr2":"Pearl Drops","pr3":"Cherry Earrings","pr4":"Star Dangles","pr5":"Heart Dangles","pr6":"Tiny Bells","pr7":"Moon Studs","pr8":"Feather Earrings","pr9":"Fishy Earrings","pr10":"Crystal Drops","pr11":"Sunflower Studs","pr12":"Strawberry Drops","pr13":"Pearl Hoops","pr14":"Lightning Bolts","pr15":"Rainbow Arcs","pr16":"Lucky Dice","pr17":"Monstera Leaves","pr18":"Bubble Drops","pr19":"Planet Earrings","pr20":"Paw Print Studs","pr21":"Bauble Earrings","pr22":"Sakura Drops","pr23":"UFO Earrings","rs1":"Kitty E-Scooter","rs2":"Crimson Armor","rs3":"Neon Night Racer","rs4":"Cloud Bunny","rs5":"Lucky Dragon","rs6":"Galaxy Star","rs7":"Shark Splash","rs8":"Aurora Phoenix","rs9":"UFO Saucer","rs10":"Sunflower","rs11":"Boba Bliss","rs12":"Watermelon Splash","rs13":"Rainbow Unicorn","rs14":"Panda Bamboo","rs15":"Ice Cream Dream","rs16":"Merlion Fountain","rs17":"Robo Kitty","rs18":"Jellyfish Glow","rs19":"Christmas Sleigh","rs20":"Sakura Blossom"};
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const done = (msg: string, status = 200) => new Response(JSON.stringify({ msg }), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return done('POST only', 405);
  let id = 0;
  try { const b = await req.json(); id = Number(b?.record?.id ?? b?.id); } catch (_) { return done('bad body', 400); }
  if (!Number.isSafeInteger(id) || id <= 0) return done('no gift id', 400);

  // claim the gift: only one call can flip emailed_at from empty, so a repeated call sends nothing
  const { data: g, error } = await admin.from('gift_log').update({ emailed_at: new Date().toISOString(), status: 'sending' })
    .eq('id', id).is('emailed_at', null).gt('created_at', new Date(Date.now() - 3600e3).toISOString())
    .select('id,sender,recipient,item').maybeSingle();
  if (error) { console.error(error); return done('db error', 500); }
  if (!g) return done('already handled');
  const mark = (status: string) => admin.from('gift_log').update({ status }).eq('id', g.id);

  const { count } = await admin.from('gift_log').select('id', { count: 'exact', head: true })
    .eq('recipient', g.recipient).eq('status', 'sent').gt('emailed_at', new Date(Date.now() - 86400e3).toISOString());
  if ((count ?? 0) >= PER_DAY) { await mark('limit'); return done('daily limit'); }

  const { data: profs } = await admin.from('profiles').select('id,ign,progress').in('id', [g.sender, g.recipient]);
  const from = profs?.find(p => p.id === g.sender), to = profs?.find(p => p.id === g.recipient);
  if (to?.progress?.ng) { await mark('off'); return done('player turned gift emails off'); }

  const { data: u, error: ue } = await admin.auth.admin.getUserById(g.recipient);
  const email = u?.user?.email;
  if (ue || !email) { await mark('no email'); return done('no email'); }
  if (!KEY) { await mark('no key'); console.error('gift-email: RESEND_API_KEY is not set'); return done('not set up', 500); }

  const who = esc(String(from?.ign || 'A friend')), me = esc(String(to?.ign || 'there'));
  const item = esc(ITEM_NAMES[g.item] || 'a surprise gift'), ride = g.item.startsWith('rs');
  const subject = `🎁 ${from?.ign || 'A friend'} sent you a gift in Locked In: Singapore!`;
  const html = `<!doctype html><html><body style="margin:0;background:#fff0f6;font-family:Nunito,'Segoe UI',Arial,sans-serif;color:#5a2d47">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff0f6;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:3px solid #ffc2d8;border-radius:26px;box-shadow:0 6px 0 #f6c9db">
<tr><td style="padding:28px 28px 8px;text-align:center"><div style="font-size:56px;line-height:1">🎁</div>
<h1 style="margin:12px 0 4px;font-size:24px;color:#e8508f">You got a gift!</h1>
<p style="margin:0;font-size:16px">Hi <b>${me}</b>, <b style="color:#e8508f">${who}</b> sent you</p></td></tr>
<tr><td style="padding:14px 28px"><div style="background:#fff6fa;border:2px dashed #ffb3d0;border-radius:18px;padding:16px;text-align:center;font-size:20px;font-weight:800;color:#b0457a">${ride ? '🛴' : '🎀'} ${item}</div></td></tr>
<tr><td style="padding:4px 28px 6px;text-align:center;font-size:15px;line-height:1.5">It's already in your ${ride ? 'garage' : 'wardrobe'}. Open the game to ${ride ? 'ride it' : 'try it on'} and say thank you!</td></tr>
<tr><td style="padding:16px 28px 26px;text-align:center"><a href="${GAME}" style="display:inline-block;background:#ff6fa8;color:#ffffff;text-decoration:none;font-weight:800;font-size:17px;padding:13px 30px;border-radius:999px;box-shadow:0 4px 0 #d94d88">Open Locked In: Singapore</a></td></tr>
</table>
<p style="max-width:480px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#a07890">You get this email because a player sent you a gift in Locked In: Singapore. Don't want these? In the game, open <b>Settings</b> and turn off <b>Gift emails</b>.</p>
</td></tr></table></body></html>`;
  const text = `Hi ${to?.ign || 'there'},\n\n${from?.ign || 'A friend'} sent you a gift in Locked In: Singapore: ${ITEM_NAMES[g.item] || 'a surprise gift'}.\nIt's already in your ${ride ? 'garage' : 'wardrobe'}. Open the game: ${GAME}\n\nDon't want these emails? In the game, open Settings and turn off Gift emails.`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [email], reply_to: 'support@lockedinsg.com', subject, html, text }),
  });
  if (!r.ok) { console.error('gift-email: Resend said', r.status, await r.text()); await mark('failed ' + r.status); return done('send failed', 502); }
  await mark('sent');
  return done('sent');
});
