import io,sys
p='v9src.html'
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    n=s.count(old)
    if n!=1:
        print('FAIL %s: found %d occurrences'%(label,n)); sys.exit(1)
    return s.replace(old,new)

# 1) CAPS -> sentence case on nav section headers
old1='text-transform:uppercase;letter-spacing:1.35px;font-size:11px;font-weight:650;'
new1='letter-spacing:-.01em;font-size:12px;font-weight:600;'
s=rep(old1,new1,'caps')

# 2a) file input CSS -> add .filebtn5
old2='input[type=file]{color:#908a81;font:inherit;max-width:100%}'
new2=('input[type=file]{color:#908a81;font:inherit;max-width:100%}'
      '.filebtn5{display:inline-flex;align-items:center;gap:9px;background:#151310;'
      'border:1px solid #2a2620;color:#dad6ce;border-radius:9px;padding:0 16px;'
      'min-height:44px;cursor:pointer;font-weight:550}'
      '.filebtn5:hover{border-color:#e8592b;color:#fff}'
      '.filebtn5 b{font-size:20px;font-weight:400;line-height:1;color:#ff8951}'
      '.filebtn5 input{position:absolute!important;width:1px;height:1px;padding:0;'
      'margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}')
s=rep(old2,new2,'filecss')

# 2b) file input HTML -> wrap in styled label
old3='<input aria-label="Įkelti klipus" type="file" multiple accept="video/mp4,image/jpeg,image/png" onchange="addFiles(this.files)">'
new3='<label class="filebtn5"><b>+</b>Įkelti klipus<input aria-label="Įkelti klipus" type="file" multiple accept="video/mp4,image/jpeg,image/png" onchange="addFiles(this.files)"></label>'
s=rep(old3,new3,'filehtml')

io.open(p,'w',encoding='utf-8').write(s)
print('OK all 3 patches applied')
