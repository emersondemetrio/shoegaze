<script>
  // What changed, as a discography: every day is a record, every hour with work in it is a track. 4.22 is day 4, at 22h. Day 0 is the day the site began.
  // The words are in public/data/changelog.json, and every build adds what came after them (tools/changelog.js). [words](address) in them is a link.
  import Cover from './Cover.svelte';
  import Top from './Top.svelte';
  import { tones } from './skies.js';
  let days = $state.raw([]);
  fetch('data/changelog.json', { cache: 'no-cache' }).then((r) => r.json()).then((x) => { days = x.days.toReversed(); }).catch(() => {});
  const when = (date) => new Date(date + 'T12:00').toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' });
  const parts = (text) => text.split(/\[([^\]]+)\]\(([^)]+)\)/).reduce((all, x, i) => (i % 3 === 2 ? [...all.slice(0, -1), { ...all.at(-1), href: x }] : [...all, { text: x }]), []);
  const label = (x) => `rgb(${tones(`list day ${x.day}`, false, x.look)[2].map(Math.round)})`;
</script>

<Top name="Changelog">{#snippet sub()}A record of this record of records.{/snippet}</Top>
<main class="body changelog">
  {#each days as x (x.day)}
    <section aria-label="Day {x.day}">
      <div class="lp" style:--label={label(x)}><i></i><Cover of="list day {x.day}" look={x.look} size={180} /><b>{x.day}</b></div>
      <div>
        <h3>{x.name || `Day ${x.day}`}</h3>
        <p class="when">{x.name ? `Day ${x.day}, ` : ''}{when(x.date)}</p>
        <ol>{#each x.hours.toReversed() as t (t.at)}<li id="{x.day}.{t.at}"><span>{x.day}.{String(t.at).padStart(2, '0')}</span><div><h4>{t.name}</h4>{#if t.text}<p>{#each parts(t.text) as p, i (i)}{#if p.href}<a href={p.href}>{p.text}</a>{:else}{p.text}{/if}{/each}</p>{/if}</div></li>{/each}</ol>
      </div>
    </section>
  {/each}
</main>

<style>
  .changelog section{display:grid;grid-template-columns:min(27vw,340px) minmax(0,1fr);gap:0 min(9vw,130px);align-items:start;margin:26px 0 74px}
  .lp{--w:min(27vw,340px);position:sticky;top:calc(var(--head,76px) + 22px);width:var(--w);height:var(--w)}
  .lp :global(canvas){position:relative;display:block;width:100%;height:100%;border-radius:3px;box-shadow:0 18px 50px rgb(var(--dark)/.6)}
  .lp::after{content:"";position:absolute;inset:0;border-radius:3px;background:var(--grain);opacity:.32;pointer-events:none}
  .lp i{position:absolute;inset:3%;left:20%;right:-14%;border-radius:50%;background:radial-gradient(circle,#12162c 0 3%,var(--label) 3.5% 17%,#0d1022 17.5% 19%,transparent 19.5%),conic-gradient(#fff0 10%,#ffffff1f 15%,#fff0 21% 58%,#ffffff1a 64%,#fff0 70%),repeating-radial-gradient(circle,#0d1022 0 3px,#1d2340 3.5px 5px)}
  .lp b{position:absolute;left:7%;bottom:3%;font-size:calc(var(--w)*.34);line-height:1;letter-spacing:-.07em;color:#fff6ee;text-shadow:-4px 0 6px rgb(var(--g3)/.6),5px 0 7px rgb(var(--g4)/.45),0 2px 14px rgb(var(--dark)/.5)}
  .changelog h3{margin:-.12em 0 4px;font-size:clamp(32px,4.2vw,60px);line-height:1;letter-spacing:-.055em;text-shadow:-3px 1px 5px rgb(var(--g3)/.8),4px -1px 6px rgb(var(--g4)/.5)}
  .when{margin:0 0 14px;color:var(--soft);font-size:17px}
  ol{margin:0;padding:0;list-style:none}li{display:grid;grid-template-columns:66px minmax(0,1fr);padding:15px 0 14px;border-top:1px solid rgb(255 241 234/.13);scroll-margin-top:96px}
  li>span{color:var(--glow);font-size:19px;line-height:1.3;font-variant-numeric:tabular-nums}h4{margin:0 0 3px;font-size:21px;line-height:1.2;letter-spacing:-.025em}li p{max-width:38em;margin:0;color:var(--soft);font-size:17px;line-height:1.45}li a{color:var(--ink);text-underline-offset:3px}
  @media(max-width:600px){.changelog section{display:block;margin:6px 0 46px}.lp{--w:58vw;position:relative;top:0;margin:0 0 24px}.changelog h3{font-size:36px}li{grid-template-columns:54px minmax(0,1fr)}li>span{font-size:17px}h4{font-size:19px}li p{font-size:16px}}
</style>
