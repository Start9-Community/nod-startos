import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

const upstreamReleaseNotes = 'https://github.com/n8n-io/nod/releases'

export const current = VersionInfo.of({
  version: '0.11.3:0',
  releaseNotes: {
    en_US: `Updates Nod to 0.11.3. Mention a Nod such as @Scout in the main chat to hand it a task. Edit CSV and Excel files in Nod. Settings → Memory, Usage, Models and Vault are simpler, and Nod's memory can be browsed and corrected. In Settings → Privacy & data, saved tool outputs can expire after 7, 30 or 90 days. Scheduled results no longer stay only in Nod when Telegram or WhatsApp is still connecting at start.

[Nod release notes 0.11.2 and 0.11.3](${upstreamReleaseNotes})`,
    es_ES: `Actualiza Nod a 0.11.3. Menciona un Nod como @Scout en el chat principal para encargarle una tarea. Edita archivos CSV y Excel dentro de Nod. Ajustes → Memoria, Uso, Modelos y Bóveda son más sencillos, y la memoria de Nod se puede consultar y corregir. En Ajustes → Privacidad y datos, los resultados guardados de las herramientas pueden caducar a los 7, 30 o 90 días. Los resultados programados ya no se quedan solo en Nod cuando Telegram o WhatsApp aún se están conectando al arrancar.

[Notas de la versión de Nod 0.11.2 y 0.11.3](${upstreamReleaseNotes})`,
    de_DE: `Aktualisiert Nod auf 0.11.3. Einen Nod wie @Scout im Hauptchat erwähnen, um ihm eine Aufgabe zu übergeben. CSV- und Excel-Dateien direkt in Nod bearbeiten. Einstellungen → Speicher, Nutzung, Modelle und Tresor sind einfacher, und Nods Gedächtnis lässt sich durchsuchen und korrigieren. Unter Einstellungen → Datenschutz & Daten können gespeicherte Werkzeugausgaben nach 7, 30 oder 90 Tagen ablaufen. Geplante Ergebnisse bleiben nicht mehr nur in Nod, wenn Telegram oder WhatsApp beim Start noch verbindet.

[Versionshinweise von Nod 0.11.2 und 0.11.3](${upstreamReleaseNotes})`,
    pl_PL: `Aktualizuje Nod do 0.11.3. Wspomnij Noda, np. @Scout, w głównym czacie, aby przekazać mu zadanie. Edytuj pliki CSV i Excel bezpośrednio w Nod. Ustawienia → Pamięć, Użycie, Modele i Sejf są prostsze, a pamięć Noda można przeglądać i poprawiać. W Ustawienia → Prywatność i dane zapisane wyniki narzędzi mogą wygasać po 7, 30 lub 90 dniach. Zaplanowane wyniki nie zostają już tylko w Nod, gdy Telegram lub WhatsApp wciąż się łączy przy starcie.

[Informacje o wydaniu Nod 0.11.2 i 0.11.3](${upstreamReleaseNotes})`,
    fr_FR: `Met à jour Nod vers 0.11.3. Mentionnez un Nod comme @Scout dans le chat principal pour lui confier une tâche. Modifiez les fichiers CSV et Excel directement dans Nod. Réglages → Mémoire, Utilisation, Modèles et Coffre sont plus simples, et la mémoire de Nod peut être consultée et corrigée. Dans Réglages → Confidentialité et données, les sorties d’outils enregistrées peuvent expirer après 7, 30 ou 90 jours. Les résultats planifiés ne restent plus seulement dans Nod quand Telegram ou WhatsApp est encore en cours de connexion au démarrage.

[Notes de version de Nod 0.11.2 et 0.11.3](${upstreamReleaseNotes})`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
