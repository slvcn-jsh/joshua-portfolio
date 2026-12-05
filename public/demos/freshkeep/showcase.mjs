import { release } from './release.mjs';

document.querySelector('#release-note').textContent = `${release.version} · Android baseline ${release.androidVersion} / ${release.androidCommit} · Updated ${new Date(`${release.updated}T12:00:00`).toLocaleDateString(undefined, { year:'numeric', month:'long', day:'numeric' })}`;
