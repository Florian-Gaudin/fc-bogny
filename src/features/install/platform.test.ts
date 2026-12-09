import { detectPlatform } from './platform'

const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  iphoneFacebook: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/FBIOS;FBAV/490.0.0.38.109;FBBV/662541361;FBDV/iPhone15,2]',
  iphoneInstagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.25.101 (iPhone15,2; iOS 18_1; fr_FR; fr)',
  ipadAsMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.81 Mobile Safari/537.36',
  androidSamsung: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  androidMessenger: 'Mozilla/5.0 (Linux; Android 14; SM-S911B Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.81 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/485.0.0.70.77;]',
  windowsEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
}

describe('détection de l’appareil', () => {
  it('iPhone : Safari, autre navigateur, réseau social', () => {
    expect(detectPlatform({ userAgent: UA.iphoneSafari }).mode).toBe('ios-safari')
    expect(detectPlatform({ userAgent: UA.iphoneChrome }).mode).toBe('ios-other')
    expect(detectPlatform({ userAgent: UA.iphoneFacebook })).toMatchObject({ mode: 'in-app', inAppName: 'Facebook', os: 'ios' })
    expect(detectPlatform({ userAgent: UA.iphoneInstagram })).toMatchObject({ mode: 'in-app', inAppName: 'Instagram' })
  })

  it('reconnaît l’iPad qui se présente comme un Mac', () => {
    expect(detectPlatform({ userAgent: UA.ipadAsMac, maxTouchPoints: 5 }).mode).toBe('ios-safari')
    expect(detectPlatform({ userAgent: UA.macSafari, maxTouchPoints: 0 }).mode).toBe('desktop')
  })

  it('Android : Chrome, Samsung Internet, Messenger', () => {
    expect(detectPlatform({ userAgent: UA.androidChrome }).mode).toBe('android')
    expect(detectPlatform({ userAgent: UA.androidSamsung }).mode).toBe('android')
    expect(detectPlatform({ userAgent: UA.androidMessenger })).toMatchObject({ mode: 'in-app', inAppName: 'Messenger', os: 'android' })
  })

  it('ordinateur', () => {
    expect(detectPlatform({ userAgent: UA.windowsEdge })).toMatchObject({ mode: 'desktop', os: 'desktop' })
  })

  it('app déjà installée, quel que soit l’appareil', () => {
    expect(detectPlatform({ userAgent: UA.iphoneSafari, standalone: true }).mode).toBe('installed')
    expect(detectPlatform({ userAgent: UA.androidChrome, standalone: true }).mode).toBe('installed')
  })
})
