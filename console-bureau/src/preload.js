// Pont minimal et en lecture seule vers la page : aucune API Node exposée.
const { contextBridge } = require('electron')
contextBridge.exposeInMainWorld('yannBureau', {
  plateforme: process.platform,
  version: process.env.npm_package_version || '1.0.0',
})
