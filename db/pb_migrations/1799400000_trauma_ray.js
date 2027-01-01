/// <reference path="../pb_data/types.d.ts" />
// Stories I told out loud, written down. One that is on the site already stays as it is.
migrate((app) => {
  const told = {
    'b/traumaray': `They were the soundtrack of my moving to Germany.

As an explorer of underground bands, I was constantly looking for new songs on Spotify. It all goes back to Spotify.

In 2021 I was more and more into shoegaze. At the end of 21, I was told I'd be moving to Germany. My life changed a lot, because pretty much everything was new, difficult, explorable. I wasn't sure of anything at the time.

I was packing stuff, getting rid of the apartment I was living in, and then I came across this playlist on Spotify named Heavy Shoegaze. I found myself liking like 95% of it. And amongst them was trauma ray: Solstice and Starve.

I still had some weeks left in Brazil and no apartment. So I went to live with some people in a city not very close to Florianópolis. It didn't work. I moved to a hotel room in Florianópolis for the last 2 weeks. The anger inside of me was building up.

And I was dating this girl. It was very cool. She was so pretty, I wanted to be with her, and I thought maybe she could visit me in Germany. She was the last person I saw in Brazil. Then she dumped me, maybe a day before I left, maybe a couple of days after. I was very mad at her. It felt like she used me for her amusement, and left me while I was about to leave the country.

The soundtrack of those 2 weeks of my life was trauma ray, Solstice and Starve.`,
    's/47639a4f80': `This song is very heavy, in a way that it's hard to digest. It really, really sticks with you if you pay attention to it.

It's kind of somebody who's mad at somebody. It gives me that energy.`,
    's/c05ba044be': 'This is the very first song of 2027 that I found and loved.',
    's/826f21a4f7': 'This is the very second song of 2027 that I found and loved.',
    's/65653ee3ee': "Ember was part of the journey. I've known it since 2022, when I was finding new songs by trauma ray.",
  };
  for (const about in told) {
    if (app.findRecordsByFilter('stories', 'about = {:a}', '', 1, 0, { a: about }).length) continue;
    const r = new Record(app.findCollectionByNameOrId('stories')); r.set('about', about); r.set('text', told[about]); r.set('at', '2027-01-01T17:10:00.000Z'); app.save(r);
  }
}, () => { /* they stay */ });
