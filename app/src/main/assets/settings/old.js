// Written so that any browser understands it: says why nothing shows when this one is too old for the rest.
if (typeof Element.prototype.replaceChildren !== 'function') document.getElementById('old').hidden = false;
