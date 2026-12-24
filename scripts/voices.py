"""One-off export of the client testimonial clips from the original camera files.

Each clip joins the passages the LBS brand film uses (youtu.be/wK0MlDurOvw), cut from the
full-quality originals. The captions repeat the film's own English subtitles; the Markaz
calligraphy passage keeps its earlier translation. Run from the project folder with FFmpeg
on the PATH: python scripts/voices.py [name ...]
"""
from pathlib import Path
import subprocess
import sys

source = Path('Images and Videos')
output = Path('assets/voices')
output.mkdir(parents=True, exist_ok=True)

# Times are seconds in the original files, found by matching the film's audio to each take.
clips = {
    'markaz-ceo': {
        'file': 'markas CEO.MP4',
        'cuts': [(184.10, 213.60), (58.30, 64.50), (246.50, 262.70)],
        'poster': 188.0,
        'captions': [
            ('The cultural centre is the heart\nof Knowledge City.', 0.00, 3.10),
            ('And the dome is at the heart of it.', 3.10, 5.48),
            ('For the interior of that dome,', 5.48, 9.45),
            ('we brought in calligraphic elements\ncreated by calligraphers in Türkiye.', 9.45, 14.85),
            ('LBS Interiors was able to\nexecute them beautifully.', 14.85, 21.40),
            ('That speaks to the quality of their work,', 21.40, 25.45),
            ('to the international standard\nof their craftsmanship.', 25.45, 29.50),
            ('The interior of Tigris is where\nthe workmanship of LBS gets highlighted.', 29.60, 35.70),
            ('Their professionalism is clearly evident\nfrom their timely completion,', 35.80, 43.50),
            ('quality of work and ambience creation.', 43.50, 51.90),
        ],
    },
    'tigris-valley-1': {
        'file': '1U9A0131.MP4',
        'cuts': [(26.90, 35.20), (81.60, 99.70), (117.75, 131.45)],
        'poster': 88.0,
        'captions': [
            ('Four years back, we had started off with\nthe concept of a premium wellness centre.', 0.00, 8.30),
            ('The fact that LBS Interiors was able to replicate quality work', 8.40, 14.80),
            ('at par with those seen in developed nations\nis something that’s commendable.', 14.80, 21.60),
            ('They were able to implement exactly\nwhat we had in mind.', 22.00, 26.40),
            ('The materials that they have used,\nbe it for flooring or ceiling,', 26.50, 33.50),
            ('were of the highest quality.', 33.50, 40.10),
        ],
    },
    'tigris-valley-2': {
        'file': '1U9A0135.MP4',
        'cuts': [(9.30, 42.20)],
        'poster': 24.0,
        'captions': [
            ('While deciding on an interior designing firm\nfor Tigris Valley Wellness Centre,', 0.00, 6.00),
            ('our architect suggested the name of\nLBS Interiors as the first option.', 6.00, 11.30),
            ('LBS Interiors was able to execute\nthe work assigned to them exactly', 11.40, 22.00),
            ('in the manner that the architect\nhad envisioned.', 22.00, 32.90),
        ],
    },
}


def stamp(t):
    return f'{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{t % 60:06.3f}'


def run(*args):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *args], check=True)


for name, clip in clips.items():
    if sys.argv[1:] and name not in sys.argv[1:]:
        continue
    file = source / clip['file']
    parts, labels = [], ''
    for i, (start, end) in enumerate(clip['cuts']):
        length = end - start
        parts.append(
            f'[0:v]trim={start}:{end},setpts=PTS-STARTPTS[v{i}];'
            f'[0:a]atrim={start}:{end},asetpts=PTS-STARTPTS,'
            f'afade=t=in:d=0.04,afade=t=out:st={length - 0.06:.2f}:d=0.06[a{i}];'
        )
        labels += f'[v{i}][a{i}]'
    graph = (
        ''.join(parts)
        + f'{labels}concat=n={len(clip["cuts"])}:v=1:a=1[v][a];'
        + '[v]fps=25,split[big][small];[big]scale=1600:-2,format=yuv420p[large];[small]scale=960:-2,format=yuv420p[little];'
        + '[a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,asplit[ao][as]'
    )
    # Two sizes: the large one for computers, the small one for phones.
    sound = ['-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart']
    run('-i', file, '-filter_complex', graph,
        '-map', '[large]', '-map', '[ao]', '-c:v', 'libx264', '-crf', '25', '-maxrate', '1500k', '-bufsize', '3000k',
        '-preset', 'medium', *sound, output / f'{name}-l.mp4',
        '-map', '[little]', '-map', '[as]', '-c:v', 'libx264', '-crf', '25', '-preset', 'medium', *sound, output / f'{name}.mp4')
    for width in (960, 1600):
        run('-ss', str(clip['poster']), '-i', file, '-frames:v', '1', '-vf', f'scale={width}:-2',
            '-quality', '82', output / f'{name}-{width}.webp')
    cues = '\n\n'.join(f'{stamp(a)} --> {stamp(b)}\n{text}' for text, a, b in clip['captions'])
    (output / f'{name}-en.vtt').write_text('WEBVTT\n\n' + cues + '\n', encoding='utf-8')
    print(name, round(sum(end - start for start, end in clip['cuts']), 2), 's')
