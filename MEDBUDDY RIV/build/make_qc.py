"""Generate character/qc.html — a static contact sheet of all 32 states."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

LABELS = {
    'happy': 'سعيد', 'joy': 'فرح', 'laugh': 'يضحك', 'glee': 'مسرور',
    'delight': 'مبتهج', 'cheer': 'متحمّس', 'smile': 'ابتسامة', 'pleased': 'راضٍ',
    'bliss': 'سعادة غامرة', 'serene': 'ساكن', 'sweet': 'لطيف', 'tender': 'رقيق',
    'soft': 'ناعم', 'bright': 'مشرق', 'excited': 'متحمس', 'playful': 'مرح',
    'passion': 'شغف', 'neutral': 'محايد', 'calm': 'هادئ', 'curious': 'فضولي',
    'thinking': 'يفكّر', 'shy': 'خجول', 'bored': 'ضجر', 'tired': 'متعب',
    'sleepy': 'ناعس', 'sad': 'حزين', 'upset': 'مستاء', 'worried': 'قلق',
    'concern': 'قلِق', 'grumpy': 'كظيم', 'angry': 'غاضب', 'surprised': 'متفاجئ',
}
EMO = {
    'happy': '\U0001f642', 'joy': '\U0001f604', 'laugh': '\U0001f606',
    'glee': '\U0001f601', 'delight': '\U0001f929', 'cheer': '\U0001f64c',
    'smile': '\U0001f60a', 'pleased': '\U0001f63a', 'bliss': '\U0001f970',
    'serene': '\U0001f60c', 'sweet': '\U0001f338', 'tender': '\U0001f90d',
    'soft': '\U0001f343', 'bright': '✨', 'excited': '\U0001f389',
    'playful': '\U0001f61c', 'passion': '\U0001f525', 'neutral': '\U0001f610',
    'calm': '\U0001f9d8', 'curious': '\U0001f9d0', 'thinking': '\U0001f914',
    'shy': '\U0001f648', 'bored': '\U0001f611', 'tired': '\U0001f613',
    'sleepy': '\U0001f634', 'sad': '\U0001f622', 'upset': '\U0001f61e',
    'worried': '\U0001f630', 'concern': '\U0001f61f', 'grumpy': '\U0001f624',
    'angry': '\U0001f620', 'surprised': '\U0001f632',
}


def main():
    m = json.load(open(os.path.join(ROOT, 'build', 'rig', 'manifest.json')))
    states = list(m['states'].keys())
    cells = []
    for s in states:
        cells.append(
            f'<figure><div class="c">'
            f'<img src="assets/torso.webp" alt="">'
            f'<img class="h" src="assets/head.webp" alt="">'
            f'<img class="b" src="assets/blush.webp" alt="">'
            f'<img class="l" src="assets/{s}__brows.webp" alt="">'
            f'<img class="l" src="assets/{s}__eyes.webp" alt="">'
            f'<img class="l" src="assets/{s}__mouth.webp" alt="">'
            f'</div><figcaption>{EMO[s]} {LABELS[s]}</figcaption></figure>')
    html = """<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>medbuddy — كل الحالات</title>
<style>
body{background:#111319;color:#e7e9f2;font-family:'Segoe UI',system-ui,sans-serif;margin:0;padding:26px}
h1{font-size:20px;margin:0 0 4px}
p.sub{color:#8b92ab;font-size:13px;margin:0 0 22px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px}
figure{margin:0;background:#181b24;border:1px solid #262b3a;border-radius:14px;
  padding:10px 8px 8px;text-align:center}
.c{position:relative;width:100%;aspect-ratio:495/700}
.c img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.h{z-index:1}.b{z-index:2}.l{z-index:3}
figcaption{font-size:12.5px;color:#b9c0d6;margin-top:6px}
</style></head><body>
<h1>medbuddy &mdash; 32 حالة عاطفية</h1>
<p class="sub">كل شخصية = جسم + رأس + خدود + حواجب + عيون + فم (طبقات مستقلة قابلة للتحريك)</p>
<div class="grid">""" + "\n".join(cells) + "</div></body></html>"
    out = os.path.join(ROOT, 'character', 'qc.html')
    open(out, 'w', encoding='utf-8').write(html)
    print('written', out, len(states), 'states')


if __name__ == '__main__':
    main()
