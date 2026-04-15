# 🐛 Debug Vocal - Impossible d'enregistrer

## 🔍 Diagnostics Possibles

### 1. Permissions Microphone

**Symptôme:** "Impossible d'accéder au microphone"

**Causes:**
- ❌ Permission microphone refusée dans le navigateur
- ❌ Pas de microphone connecté
- ❌ Microphone utilisé par une autre application

**Solutions:**

#### Chrome
1. Cliquer sur l'icône 🔒 ou ℹ️ à gauche de l'URL
2. Permissions → Microphone → Autoriser
3. Recharger la page (F5)

#### Firefox
1. Cliquer sur l'icône 🔒 à gauche de l'URL
2. Permissions → Microphone → Autoriser
3. Recharger la page (F5)

#### Edge
1. Paramètres → Confidentialité → Microphone
2. Autoriser pour le site
3. Recharger la page (F5)

### 2. HTTPS Requis

**Symptôme:** getUserMedia ne fonctionne pas

**Cause:** Le navigateur bloque l'accès au microphone sur HTTP

**Solutions:**
- ✅ Utiliser `localhost` (autorisé)
- ✅ Utiliser HTTPS
- ❌ Éviter les IP (ex: 192.168.x.x)

**Vérifier l'URL:**
```
✅ http://localhost:3000
✅ https://brainet.com
❌ http://192.168.1.100:3000
```

### 3. Backend Non Démarré

**Symptôme:** Erreur 404 ou 500 sur /api/upload/audio

**Solution:**
```bash
cd backend
npm start
```

**Vérifier:**
```
✅ "Server running on port 5000"
✅ Pas d'erreur au démarrage
```

### 4. MediaRecorder Non Supporté

**Symptôme:** Erreur "MediaRecorder is not defined"

**Cause:** Navigateur trop ancien

**Solution:** Mettre à jour le navigateur
- Chrome 47+
- Firefox 25+
- Edge 79+
- Safari 14.1+

### 5. Format Audio Non Supporté

**Symptôme:** Enregistrement fonctionne mais upload échoue

**Cause:** Format audio/webm non géré

**Solution:** Déjà corrigé dans le code

## 🧪 Tests de Diagnostic

### Test 1: Vérifier Permissions
```javascript
// Console navigateur (F12)
navigator.mediaDevices.getUserMedia({ audio: true })
  .then(stream => {
    console.log('✅ Microphone accessible');
    stream.getTracks().forEach(track => track.stop());
  })
  .catch(error => {
    console.error('❌ Erreur:', error.name, error.message);
  });
```

**Résultats possibles:**
- `✅ Microphone accessible` → Permissions OK
- `❌ NotAllowedError` → Permission refusée
- `❌ NotFoundError` → Pas de microphone
- `❌ NotSupportedError` → HTTPS requis

### Test 2: Vérifier MediaRecorder
```javascript
// Console navigateur (F12)
console.log('MediaRecorder:', typeof MediaRecorder);
console.log('Formats supportés:', MediaRecorder.isTypeSupported('audio/webm'));
```

**Résultats attendus:**
```
MediaRecorder: function
Formats supportés: true
```

### Test 3: Vérifier Backend
```bash
# Terminal
curl -X POST http://localhost:5000/api/upload/audio
```

**Résultat attendu:**
```json
{"error":"Aucun fichier audio"}
```

Si erreur 404 → Backend pas démarré

### Test 4: Vérifier Console Navigateur
```
F12 → Console
```

**Chercher:**
- Erreurs rouges
- Messages "Erreur enregistrement audio"
- Messages "Audio upload error"

## 🔧 Solutions Rapides

### Solution 1: Réautoriser Microphone
```
1. Paramètres navigateur
2. Confidentialité et sécurité
3. Paramètres des sites
4. Microphone
5. Supprimer localhost
6. Recharger la page
7. Autoriser à nouveau
```

### Solution 2: Tester avec Bouton Test
Ajoute ce code temporaire dans MessagingPage.js:

```javascript
// Bouton de test à ajouter dans le JSX
<button onClick={async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        console.log('✅ Microphone OK');
        alert('Microphone fonctionne!');
        stream.getTracks().forEach(track => track.stop());
    } catch (error) {
        console.error('❌ Erreur:', error);
        alert('Erreur: ' + error.message);
    }
}}>
    Test Microphone
</button>
```

### Solution 3: Vérifier Microphone Système

**Windows:**
```
1. Paramètres → Son
2. Entrée → Choisir périphérique d'entrée
3. Tester le microphone
4. Vérifier le volume
```

**Mac:**
```
1. Préférences Système → Son
2. Entrée
3. Sélectionner microphone
4. Vérifier niveau d'entrée
```

### Solution 4: Redémarrer Tout
```bash
# 1. Arrêter frontend
Ctrl + C (dans terminal frontend)

# 2. Arrêter backend
Ctrl + C (dans terminal backend)

# 3. Redémarrer backend
cd backend
npm start

# 4. Redémarrer frontend
cd frontend
npm start

# 5. Recharger navigateur
F5 ou Ctrl + F5
```

## 📊 Checklist Debug

- [ ] Backend démarré (port 5000)
- [ ] Frontend démarré (port 3000)
- [ ] URL = localhost (pas IP)
- [ ] Permission microphone autorisée
- [ ] Microphone connecté et fonctionnel
- [ ] Navigateur à jour
- [ ] Console sans erreurs
- [ ] Test getUserMedia réussi
- [ ] Route /api/upload/audio existe (pas 404)

## 🎯 Message d'Erreur Exact

**Dis-moi exactement ce que tu vois:**
1. Message d'erreur dans l'interface?
2. Message dans la console (F12)?
3. Le bouton microphone apparaît?
4. L'animation rouge démarre?
5. Erreur au moment de l'upload?

**Avec ces infos, je pourrai t'aider précisément! 🔍**
