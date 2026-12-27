[app]
# {{APP_NAME}} — {{SIGNATURE}}
title = {{APP_NAME}}
package.name = {{APP_SLUG}}
package.domain = com.kelegn
source.dir = .
source.include_exts = py,png,jpg,kv,atlas
version = 1.0.0
requirements = python3,kivy
orientation = portrait
fullscreen = 0
android.api = 33
android.minapi = 24
android.archs = arm64-v8a

[buildozer]
log_level = 2
warn_on_root = 1
