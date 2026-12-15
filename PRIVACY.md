# 내맘대로 자막 개인정보처리방침

적용 대상: Chrome 확장 프로그램 '내맘대로 자막' 1.3.5  ·  작성일: 2026년 12월 15일

'내맘대로 자막'은 사용자가 직접 고른 자막을 현재 탭에 표시하고 영상에 맞춰 재생합니다. 이 기능에 필요한 정보를 브라우저 안에서 처리합니다. 계정이나 별도 서버가 필요하지 않으며, 자막 파일을 개발자나 번역 서비스에 업로드하지 않습니다.

## 어떤 정보를 왜 사용하나요?

- **선택한 파일**: 사용자가 파일 열기 창에서 선택한 SRT, SMI, SAMI 파일의 이름과 내용(대사, 시간, 언어 정보)을 읽어 표시하고 검색합니다. 인코딩 변경에 대비해 현재 파일을 메모리에 둡니다. 다른 파일을 찾아보거나 원본을 변경하지 않습니다.
- **현재 탭과 영상**: 사용자가 아이콘을 누른 탭의 주소를 확인해 해당 사이트에 맞는 재생 방식이 필요한지 판단합니다. 자동 싱크를 켜면 접근할 수 있는 영상 요소와 플레이어의 현재 시간, 길이, 재생 상태, 배속 및 표시 상태 등을 확인합니다. 페이지 전환을 구분할 때 현재 경로를 임시로 사용할 수 있습니다. 사용자의 전체 방문 기록을 조회하거나 방문 페이지 목록을 만들지 않습니다.
- **자막 조작**: 대사 검색어, 언어와 인코딩 선택, 위치, 글자 크기, 불투명도, 지연값을 자막을 표시하는 데 사용합니다. 자막 창을 끌거나 단축키를 쓸 때 필요한 입력에 반응합니다. 다른 입력 내용이나 클릭 내역을 기록하거나 사용자 행동을 분석하지 않습니다.

## 브라우저 권한과 페이지 연동

- **activeTab**: 사용자가 실행한 현재 탭에 일시적으로 접근합니다.
- **scripting**: 확장 패키지 안에 포함된 코드를 그 탭에서 실행해 자막과 조절창을 표시하고 영상과 동기화합니다.

자동 싱크에서 재생, 정지 또는 이동을 선택하면 해당 웹페이지의 영상 플레이어도 그 명령을 받습니다. Disney+ 웹에서는 패키지에 포함된 보조 코드가 페이지 안에서 플레이어의 시간 정보를 읽고 명령을 전달할 수 있습니다. 이 연동에 자막 파일명, 대사 또는 검색어를 전달하지 않습니다. 영상이나 음성을 녹화, 녹음, 다운로드하지 않습니다.

## 저장, 전송 및 삭제

확장 프로그램은 파일과 설정을 현재 작업 중인 탭의 메모리에서만 사용합니다. 개발자 서버, Chrome 동기화 저장소 또는 디스크에 별도 사본이나 사용 기록을 남기지 않습니다. 자막만 보기로 설정창을 숨기면 자막은 계속 재생됩니다. **×로 자막 창 전체를 닫거나 탭을 새로고침하거나 닫으면** 작업이 종료됩니다. 원본은 사용자의 기기에 그대로 남습니다.

확장 프로그램에는 자체 네트워크 요청, 사용자 추적, 광고, 분석 서비스가 없습니다. 처리한 데이터를 개발자에게 전송하거나 판매하지 않으며 광고, 프로파일링, 신용 평가 또는 대출에 사용하지 않습니다. 영상 사이트 자체의 스트리밍 및 이용 정보 처리는 해당 사이트의 정책을 따릅니다.

## 제한적 사용 및 문의

이 확장 프로그램은 Chrome API를 통해 얻은 정보를 위 자막 기능에만 사용하며, [Chrome 웹 스토어 사용자 데이터 정책](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)과 [제한적 사용 요건](https://developer.chrome.com/docs/webstore/program-policies/limited-use)을 준수합니다.

개인정보 관련 문의는 [프로젝트 문의 게시판](https://github.com/anpet/naemam-subtitles/issues)을 이용해 주세요. 공개 게시판에는 개인 연락처, 자막 원본이나 비공개 시청 링크를 올리지 마세요. 문의를 직접 작성하는 경우 해당 게시물에는 GitHub의 개인정보처리방침이 적용됩니다.

---

## Privacy summary in English

Naemam Subtitles processes the selected subtitle file and its name, subtitle controls, the current tab address, and accessible media timing and playback state locally to display and synchronize subtitles. The extension does not retain a browsing log or upload the file, text, searches, settings or browsing data. On supported pages it may exchange time information and user-requested playback commands with the page player. Close the overlay with × or reload or close the tab to end the session. The extension does not sell data or use it for ads, analytics or credit decisions. Its use of information obtained through Chrome APIs complies with the Chrome Web Store User Data Policy, including the Limited Use requirements.
