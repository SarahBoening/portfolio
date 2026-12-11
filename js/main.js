import { installLanguage } from './i18n.js'
import { installTheme } from './theme.js'
import { installHeader, installMenu, installActiveSection } from './nav.js'
import { installMailLinks } from './mail.js'
import { installReferenceReveals, installTimelineWave } from './reveal.js'
import { installIllustrations } from './illustrations.js'

installTheme()
installHeader()
installMenu()
installActiveSection()
installMailLinks()
installReferenceReveals()
installTimelineWave()
installIllustrations()
installLanguage()
