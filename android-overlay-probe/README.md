# 내맘대로 자막 · 안드로이드 표시 테스트

디즈니플러스 같은 영상 앱 위에 한국어 문구를 띄울 수 있는지 확인하는 작은 테스트 앱입니다. 앱 버전은 `0.1.0-test`, Android 8.0 이상을 대상으로 합니다.

[테스트 APK](downloads/Naemam_Subtitles_Overlay_Test_0.1.0.apk) · [검증 기록](BUILD.md) · [파일 해시](downloads/SHA256SUMS.txt)

## 휴대폰에서 확인하기

1. 제공된 `Naemam_Subtitles_Overlay_Test_0.1.0.apk`를 휴대폰에서 열어 설치합니다.
2. '내맘대로 자막 · 테스트'를 열고 '다른 앱 위에 표시 허용'을 누릅니다. 설정에서 이 앱을 찾아 허용한 뒤 돌아옵니다.
3. '테스트 자막 띄우기'를 누릅니다. 알림은 선택 사항이며, 허용하면 알림창에 종료 버튼이 생깁니다.
4. 홈 화면 위에 '이 문장이 영상 위에 보이나요?'라는 문구와 증가하는 초 숫자가 보이는지 확인합니다.
5. 디즈니플러스를 열어 영상을 재생하고 전체화면으로 전환합니다. 문구와 초 숫자가 계속 보이는지 확인합니다.
6. 자막 문구를 끌어서 위치를 바꿔 봅니다. 자막 바깥의 화면에서는 원래 영상 앱을 조작할 수 있습니다.
7. 테스트를 마치면 자막의 × 버튼, 알림의 종료 버튼, 또는 이 앱의 '테스트 종료'를 누릅니다.

초 숫자는 테스트 앱의 실행 시간입니다. 영상의 재생 시간이 아닙니다.

## 확인할 결과

| 화면 | 확인할 내용 |
| --- | --- |
| 홈 화면 | 문구가 보이고 초 숫자가 증가하는지 |
| 디즈니플러스 목록 | 같은 문구가 유지되는지 |
| 영상 재생 / 전체화면 | 문구가 유지되고 영상 재생이 정상적인지 |
| 가로·세로 회전 | 자막이 화면 안에 남고 드래그가 가능한지 |
| 종료 후 | 문구와 실행 알림이 모두 사라지는지 |

전체화면에서만 사라진다면 홈 화면과 디즈니플러스의 어느 단계에서 달라지는지 알려 주세요. 이 테스트 앱은 앱별 오버레이 차단을 우회하지 않습니다.

## 이번 테스트의 범위

- 미리 정해진 한국어 테스트 문구 표시, 경과 시간, 위치 이동, 닫기
- SRT·SMI 읽기, 영상 시간 읽기, 자동 싱크는 아직 없음
- 인터넷 권한, 계정 로그인, 화면 캡처, 마이크, 접근성 서비스, 알림 내용 읽기 없음
- 표시 권한, 포그라운드 서비스 권한, 선택적인 알림 표시 권한 사용
- 명시적으로 시작한 동안만 실행. 부팅 시 자동 실행 및 프로세스 종료 후 자동 재시작 없음
- 사용자가 종료하면 창과 서비스 알림 제거

다른 앱 위에 표시하는 기능의 구현과 특정 영상 앱에서의 실제 호환성은 별개입니다. 디즈니플러스에서의 표시 여부는 사용자 기기에서 확인해야 합니다.

## 빌드

JDK 17, Gradle 8.13, Android SDK 36, Build Tools 35.0.0을 사용합니다. 외부 앱 라이브러리 없이 Android 기본 API로 작성했습니다.

이 디렉터리에서 다음 명령으로 빌드합니다.

```sh
gradle --no-daemon :app:assembleDebug :app:lintDebug
```

APK 경로: `app/build/outputs/apk/debug/app-debug.apk`

GitHub Actions 빌드 설정도 포함되어 있습니다. 이번 실행은 서버 배정 전에 중단되어, 현재 제공하는 APK는 아래의 직접 빌드 방식으로 만들었습니다. Java 컴파일, Android 리소스·DEX 생성, APK 서명·정렬·권한 검사를 통과했습니다. Gradle lint와 실제 기기 실행 검사는 아직 수행하지 못했습니다.

Gradle 없이 공식 Android SDK Build Tools와 컴파일러 모듈이 있는 Java 환경에서도 만들 수 있습니다.

```sh
python3 build_apk.py --android-jar /path/to/android-36/android.jar --build-tools /path/to/build-tools/35.0.0 --keystore /private/path/android-debug.keystore --out /path/to/output
```

서명 키는 저장소 밖에 두고 다음 테스트 빌드에 재사용합니다. 키 파일은 배포 파일에 포함하지 않습니다.

테스트용 debug 서명 APK입니다. 서명이 달라진 후속 테스트 APK로 업데이트할 때 설치 오류가 나면 기존 테스트 앱을 제거한 뒤 새 APK를 설치할 수 있습니다. 이 앱은 사용자 자막 파일을 저장하지 않습니다.

## 구현 참고

- [오버레이 창](https://developer.android.com/reference/android/view/WindowManager.LayoutParams#TYPE_APPLICATION_OVERLAY)
- [포그라운드 서비스 유형](https://developer.android.com/develop/background-work/services/fgs/service-types#special-use)
- [백그라운드 시작 제한](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start)

`TYPE_APPLICATION_OVERLAY`를 사용하고 `specialUse` 서비스로 실행합니다. 서비스는 사용자에게 보이는 Activity에서 버튼을 누를 때 시작합니다. Android 12 이상의 앱별 오버레이 차단을 존중합니다.
