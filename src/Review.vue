<script setup>
import { db, role, scriptPreview, find, audit } from "./ledger";
function review(r, state) {
  if (role.value !== "Pharmacist" || r.state !== "Pending") return;
  const note =
    state === "Approved"
      ? "Simulation only"
      : prompt("Reason or requested correction (fictional only)");
  if (!note?.trim()) return;
  r.note = note;
  r.state = state;
  URL.revokeObjectURL(scriptPreview.get(r.id));
  scriptPreview.delete(r.id);
  audit("Demo review · " + state, "#" + r.id);
}
</script>
<template>
  <div class="tile">
    <h3>Sample document review</h3>
    <p>
      Choose Pharmacist in the role preview to simulate review. Images and PDFs
      live in memory until reviewed or refreshed. No real authorization is
      issued.
    </p>
  </div>
  <section class="tile" v-for="r in db.scripts" :key="r.id">
    <div class="row">
      <h3>#{{ r.id }} · {{ find(r.pid).name }} × {{ r.qty }}</h3>
      <mark>{{ r.used ? "Used" : r.state }}</mark>
    </div>
    <p>{{ r.day }} · {{ r.note }}</p>
    <template v-if="role === 'Pharmacist' && r.state === 'Pending'"
      ><a
        v-if="scriptPreview.has(r.id)"
        :href="scriptPreview.get(r.id)"
        target="_blank"
        rel="noopener noreferrer"
        >Open sample →</a
      >
      <p v-else>Preview expired. Request a replacement.</p>
      <div class="toolbar">
        <button
          v-if="scriptPreview.has(r.id)"
          class="primary"
          @click="review(r, 'Approved')"
        >
          Approve sample</button
        ><button @click="review(r, 'Correction requested')">
          Request correction</button
        ><button @click="review(r, 'Rejected')">Reject</button>
      </div></template
    >
  </section>
  <p v-if="!db.scripts.length">
    No requests.
    <RouterLink to="/prescription">Try a sample submission →</RouterLink>
  </p>
</template>
