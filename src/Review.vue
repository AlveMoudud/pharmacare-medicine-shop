<script setup>
import { ask } from "./locale";
import { db, role, scriptPreview, find, audit } from "./ledger";
function review(r, state) {
  if (role.value !== "Pharmacist" || r.state !== "Pending") return;
  const note =
    state === "Approved"
      ? "Simulation only"
      : ask("Reason or requested correction (fictional only)");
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
    <h3>{{ $l("Sample document review") }}</h3>
    <p>
      {{
        $l(
          "Choose Pharmacist in the role preview to simulate review. Images and PDFs live in memory until reviewed or refreshed. No real authorization is issued.",
        )
      }}
    </p>
  </div>
  <section class="tile" v-for="r in db.scripts" :key="r.id">
    <div class="row">
      <h3>#{{ $l(r.id) }} · {{ $l(find(r.pid).name) }} × {{ $l(r.qty) }}</h3>
      <mark>{{ $l(r.used ? "Used" : r.state) }}</mark>
    </div>
    <p>{{ $l(r.day) }} · {{ $l(r.note) }}</p>
    <template v-if="role === 'Pharmacist' && r.state === 'Pending'"
      ><a
        v-if="scriptPreview.has(r.id)"
        :href="scriptPreview.get(r.id)"
        target="_blank"
        rel="noopener noreferrer"
        >{{ $l("Open sample →") }}</a
      >
      <p v-else>{{ $l("Preview expired. Request a replacement.") }}</p>
      <div class="toolbar">
        <button
          v-if="scriptPreview.has(r.id)"
          class="primary"
          @click="review(r, 'Approved')"
        >
          {{ $l("Approve sample") }}</button><button
          @click="review(r, 'Correction requested')"
        >
          {{ $l("Request correction") }}</button
        ><button @click="review(r, 'Rejected')">{{ $l("Reject") }}</button>
      </div></template
    >
  </section>
  <p v-if="!db.scripts.length">
    {{ $l("No requests.") }}
    <RouterLink to="/prescription">{{
      $l("Try a sample submission →")
    }}</RouterLink>
  </p>
</template>
