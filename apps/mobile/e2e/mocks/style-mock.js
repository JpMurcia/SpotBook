// Nativewind/Metro procesan global.css en la app real; bajo Jest no hay bundler de CSS, así que
// se reemplaza por un módulo vacío (registrado vía moduleNameMapper en e2e/jest.config.js).
module.exports = {};
