/* Padilla keeps its own storage names so it never mixes with another branch on the same web address.
   A device that still has data under the old shared names is sent once to migrate.html. Must load before every other script. */
(function () {
  try {
    if (localStorage.getItem('mbcpadilla.migrated')) return;
    for (var i = 0; i < localStorage.length; i++) {
      if (localStorage.key(i).indexOf('marinabays_') === 0) {
        location.replace('../../migrate.html?back=' + encodeURIComponent(location.pathname + location.search));
        return;
      }
    }
    localStorage.setItem('mbcpadilla.migrated', 'none');
  } catch (e) {}
})();
