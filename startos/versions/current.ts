import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

const upstreamReleaseNotes = 'https://github.com/n8n-io/nod/releases'

export const current = VersionInfo.of({
  version: '0.11.4:0',
  releaseNotes: {
    en_US: `Updates Nod to 0.11.4. Nod now checks your connected providers for new models at startup and once a day. When your ChatGPT plan reaches its limit before an answer starts, Nod continues on your backup model. A repeating schedule reports a rejected key or sign-in once, and fewer disconnects are expected on WhatsApp. Some older models were removed: if yours is unavailable, choose another in Settings → Models.

[Nod release notes 0.11.4](${upstreamReleaseNotes})`,
    es_ES: `Actualiza Nod a 0.11.4. Nod ahora busca modelos nuevos en tus proveedores conectados al arrancar y una vez al día. Cuando tu plan de ChatGPT llega a su límite antes de que empiece una respuesta, Nod continúa con tu modelo de respaldo. Una programación repetida avisa una sola vez de una clave o sesión rechazada, y se esperan menos desconexiones en WhatsApp. Se han retirado algunos modelos antiguos: si el tuyo no está disponible, elige otro en Ajustes → Modelos.

[Notas de la versión de Nod 0.11.4](${upstreamReleaseNotes})`,
    de_DE: `Aktualisiert Nod auf 0.11.4. Nod sucht jetzt beim Start und einmal täglich bei deinen verbundenen Anbietern nach neuen Modellen. Erreicht dein ChatGPT-Abo sein Limit, bevor eine Antwort beginnt, macht Nod mit deinem Ersatzmodell weiter. Ein wiederkehrender Zeitplan meldet einen abgelehnten Schlüssel oder eine abgelehnte Anmeldung nur einmal, und WhatsApp sollte seltener die Verbindung verlieren. Einige ältere Modelle wurden entfernt: Ist deines nicht verfügbar, wähle ein anderes unter Einstellungen → Modelle.

[Versionshinweise von Nod 0.11.4](${upstreamReleaseNotes})`,
    pl_PL: `Aktualizuje Nod do 0.11.4. Nod sprawdza teraz u podłączonych dostawców, czy są nowe modele — przy starcie i raz dziennie. Gdy plan ChatGPT osiągnie limit, zanim zacznie się odpowiedź, Nod kontynuuje na modelu zapasowym. Powtarzający się harmonogram zgłasza odrzucony klucz lub logowanie tylko raz, a WhatsApp powinien rzadziej się rozłączać. Usunięto niektóre starsze modele: jeśli Twój jest niedostępny, wybierz inny w Ustawienia → Modele.

[Informacje o wydaniu Nod 0.11.4](${upstreamReleaseNotes})`,
    fr_FR: `Met à jour Nod vers 0.11.4. Nod vérifie désormais au démarrage et une fois par jour si vos fournisseurs connectés proposent de nouveaux modèles. Quand votre abonnement ChatGPT atteint sa limite avant le début d’une réponse, Nod continue avec votre modèle de secours. Une planification répétée ne signale qu’une fois une clé ou une connexion refusée, et WhatsApp devrait se déconnecter moins souvent. Certains anciens modèles ont été retirés : si le vôtre n’est plus disponible, choisissez-en un autre dans Réglages → Modèles.

[Notes de version de Nod 0.11.4](${upstreamReleaseNotes})`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
