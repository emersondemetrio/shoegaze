# Reads the text of YouTube pages for the Add page: names, lengths, descriptions, comments and playlists. Nothing is downloaded.
# yt-dlp does the reading. It runs alone in its own container, without any data, and only the database can reach it. No key and no account.
#   /list?id=PL...      every video of a playlist, short
#   /list?id=RD...&v=   the start of a mix, which YouTube makes from a video and never ends
#   /videos?ids=a,b     up to 5 videos, with their descriptions and comments
#   /lengths?ids=a,b    only how long they are: { lengths: { id: seconds } }
import hashlib, json, os, re, subprocess, threading, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

YT, FROM = os.environ.get('YT_DLP', '/tmp/yt-dlp'), 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/'
MOST, MIX, LONG = 500, 25, 720  # videos of one playlist, and of a mix. Longer than 12 minutes may be many songs
TIMES = re.compile(r'\d{0,3}:[0-5]\d')
one = threading.Lock()  # one question at a time, YouTube does not like a crowd


def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def update():
    """YouTube changes often, and yt-dlp follows. A new one counts only when its checksum is right."""
    while True:
        try:
            want = re.search(r'^([0-9a-f]{64})\s+yt-dlp$', get(FROM + 'SHA2-256SUMS').decode(), re.M).group(1)
            if not os.path.exists(YT) or hashlib.sha256(open(YT, 'rb').read()).hexdigest() != want:
                new = get(FROM + 'yt-dlp')
                if hashlib.sha256(new).hexdigest() != want:
                    raise ValueError('wrong checksum')
                with open(YT + '.new', 'wb') as f:
                    f.write(new)
                os.replace(YT + '.new', YT)
                print('new yt-dlp', want[:12], flush=True)
        except Exception as error:
            print('no update', error, flush=True)
        time.sleep(86400 if os.path.exists(YT) else 60)


def read(*more, limit=170):
    with one:
        x = subprocess.run(['python3', YT, '--ignore-config', '--no-cache-dir', '--skip-download', '--ignore-no-formats-error', '--ignore-errors', '-j', *more], capture_output=True, text=True, timeout=limit)
    return [json.loads(line) for line in x.stdout.splitlines() if line.startswith('{')], x.stderr


def plays(v):
    """Whether other sites may play it. YouTube tells every site that asks."""
    try:
        get('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote('https://www.youtube.com/watch?v=' + v))
    except urllib.error.HTTPError as error:
        return error.code not in (400, 401, 403, 404)
    except Exception:
        pass
    return True


def short(x):
    return {'v': x['id'], 'title': x.get('title') or '', 'by': x.get('channel') or x.get('uploader') or '', 'len': int(x.get('duration') or 0), 'text': '', 'comments': []}


def topic(name):
    return re.sub(r'( - Topic|\s+Official)+$', '', name.strip()) + ' - Topic'


def whole_list(id, v):
    mix = id.startswith('RD')
    found, said = read('--flat-playlist', '--playlist-end', str(MIX if mix else MOST), f'https://www.youtube.com/watch?v={v}&list={id}' if mix else 'https://www.youtube.com/playlist?list=' + id)
    if not found:
        return why(said, 'that playlist is private, or gone')
    seen = {x['id']: x for x in found if x.get('title') not in (None, '[Private video]', '[Deleted video]')}
    videos = [short(x) for x in seen.values()]
    with ThreadPoolExecutor(8) as crowd:
        for video, ok in zip(videos, crowd.map(plays, seen)):
            video['embed'], video['more'] = ok, ok and video['len'] > LONG
    name = found[0].get('playlist_title') or ''
    if mix:
        name = re.sub(r'^Mix\s+[-–]\s+(.+)$', r'\1 Mix', name)
    if id.startswith('OLAK'):  # a record of YouTube Music: the band is the channel, and only the song is the title
        name = re.sub(r'^Album - ', '', name)
        for video in videos:
            video['by'], video['album'] = topic(video['by']), name
    return {'name': name, 'videos': videos, 'gone': len(found) - len(videos)}


def lengths(ids):
    """The page of a video often hides how long it is. The mix YouTube makes from it starts with the video itself, and says it."""
    found, _ = read('--flat-playlist', '--playlist-end', '1', *[f'https://www.youtube.com/watch?v={v}&list=RD{v}' for v in ids])
    return {x['id']: int(x['duration']) for x in found if x.get('id') in ids and x.get('duration')}


def some(ids):
    found, said = read('--no-playlist', '--write-comments', '--extractor-args', 'youtube:comment_sort=top;max_comments=40,40,0,0', *['https://www.youtube.com/watch?v=' + v for v in ids])
    videos = []
    for x in found:
        text = x.get('description') or ''
        if not text and re.match(r'youtube video #', x.get('title') or 'youtube video #'):
            continue  # YouTube sent an empty page
        video = {**short(x), 'text': text, 'embed': plays(x['id'])}
        # The music channels of YouTube itself: the band is the channel, and only the song is the title.
        if text.startswith('Provided to YouTube by'):
            band = re.search(re.escape(' · ') + r'([^·\n]+)', text)
            video['by'] = topic(band.group(1) if band else video['by'])
        # Without times in the description, somebody may have written them in a comment.
        if len(TIMES.findall(text)) < 3:
            video['comments'] = sorted((c['text'] for c in x.get('comments') or [] if len(TIMES.findall(c.get('text') or '')) > 1), key=lambda c: -len(TIMES.findall(c)))[:8]
        videos.append(video)
    missing = [x['v'] for x in videos if not x['len']]
    known = lengths(missing) if missing else {}
    for video in videos:
        video['len'] = video['len'] or known.get(video['v'], 0)
    return {'name': '', 'videos': videos, 'gone': len(ids) - len(videos)} if videos else why(said, 'that video is private, or gone')


def why(said, gone):
    print(said[-600:], flush=True)
    return {'said': 'YouTube does not answer this server now. try again later' if re.search(r'not a bot|HTTP Error 429|timed out|Unable to download', said) and not re.search(r'[Pp]rivate|unavailable|does not exist|removed|HTTP Error 400', said) else gone}


class Server(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        ask = {k: v[0] for k, v in urllib.parse.parse_qs(url.query).items()}
        ids = [v for v in ask.get('ids', '').split(',') if re.fullmatch(r'[\w-]{11}', v, re.A)][:5]
        try:
            if url.path == '/health':
                x = {'ok': os.path.exists(YT)}
            elif url.path == '/list' and re.fullmatch(r'[\w-]{12,64}', ask.get('id', ''), re.A):
                x = whole_list(ask['id'], (re.findall(r'^[\w-]{11}$', ask.get('v', ''), re.A) or [ask['id'][-11:]])[0])
            elif url.path == '/videos' and ids:
                x = some(ids)
            elif url.path == '/lengths' and ids:
                x = {'lengths': lengths(ids)}
            else:
                x = {'said': 'not a link'}
        except Exception as error:
            print('broke', repr(error)[:300], flush=True)
            x = {'said': 'YouTube did not answer. try again'}
        body = json.dumps(x).encode()
        self.send_response(200)
        self.send_header('content-type', 'application/json')
        self.send_header('content-length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *x):
        pass


if __name__ == '__main__':
    if not os.environ.get('YT_DLP'):
        threading.Thread(target=update, daemon=True).start()
    ThreadingHTTPServer(('', 8080), Server).serve_forever()
