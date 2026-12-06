# Converts the Playwright WebM recording to a constant-frame-rate MP4 Remotion can seek in exactly.
$ff = "$PSScriptRoot\..\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe"
$dir = "$PSScriptRoot\..\public\footage"
& $ff -hide_banner -loglevel error -y -i "$dir\web-demo.webm" -r 30 -c:v libx264 -crf 16 -g 15 -bf 0 -pix_fmt yuv420p "$dir\web-demo.mp4"
& "$PSScriptRoot\..\node_modules\@remotion\compositor-win32-x64-msvc\ffprobe.exe" -v error -select_streams v -show_entries stream=time_base,nb_frames -of csv=p=0 "$dir\web-demo.mp4"
