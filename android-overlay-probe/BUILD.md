# 표시 테스트 0.1.0 빌드 기록

확인 날짜: 2026-12-09

## 결과

- 설치 파일: `Naemam_Subtitles_Overlay_Test_0.1.0.apk`
- 패키지: `com.anpet.naemamsubtitles.overlaytest`
- 버전: `0.1.0-test` (versionCode 1)
- minSdk 26, targetSdk 36
- Java 컴파일과 Android 리소스·DEX 생성 성공
- APK v2·v3 서명 검증 통과
- ZIP 정렬 검사 통과
- APK 안의 패키지명, 버전, 최소·대상 SDK, 권한 4개 검사 통과
- 실제 Android 기기 및 디즈니플러스 전체화면에서의 표시 여부: 아직 미확인
- Gradle lint: 미실행. GitHub Actions 작업은 실행 서버가 배정되기 전에 실패함

APK SHA-256:

```
3c656017ecfc39aac04cebdac38d3f8a33a066115bdceb5718e1dca278fe1042
```

테스트 서명 인증서 SHA-256:

```
7b39d5249f905c1a1b2d5fdf068f931347dcd1fbee9e665d3f9f30648a57f11b
```

## 도구

공식 Android SDK 저장소의 체크섬과 다운로드한 도구 파일을 대조했습니다.

| 파일 | SHA-256 |
| --- | --- |
| platform-36_r02.zip | 37607369a28c5b640b3a7998868d45898ebcb777565a0e85f9acf36f29631d2e |
| build-tools_r35_linux.zip | bd3a4966912eb8b30ed0d00b0cda6b6543b949d5ffe00bea54c04c81e1561d88 |

Java 21.0.13.1의 컴파일러를 사용해 Java 17 바이트코드를 생성했습니다. 공식 Build Tools 35.0.0의 AAPT2, D8, zipalign, apksigner를 사용했습니다. 직접 빌드 스크립트는 `build_apk.py`입니다.

빌드 과정에서 매니페스트 사본에 패키지명, 테스트용 debuggable 설정, SDK·버전 정보를 적용합니다. 실행 코드, 리소스와 요청 권한은 소스의 내용 그대로입니다. 개인 서명 키는 저장소와 다운로드 파일에서 제외했습니다.
