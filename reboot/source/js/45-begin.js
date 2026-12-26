// ---------- Somebody is always here, and the blade in the dead knight is the very one he will pull out ----------
newPlayer(0, 'You', true); resetFight();
{ const b = king.u.sword2.clone(); b.visible = true; b.material = king.u.sword2.material; b.scale.setScalar(KING_SIZE); b.position.set(0, 0, 0); b.rotation.set(Math.PI, .5, .07); bladeProp.clear(); bladeProp.add(b); }
