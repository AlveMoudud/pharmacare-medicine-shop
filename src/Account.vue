<script setup>
import { ref, computed } from "vue";
import { db } from "./ledger";
import { useShop } from "./shop";
import { bengali } from "./locale";
import {
  ShieldCheck,
  KeyRound,
  BadgeCheck,
  Mail,
  Smartphone,
} from "lucide-vue-next";
const s = useShop(),
  t = s.t,
  p = db.profile;
const mode = ref("login"),
  alias = ref(""),
  channel = ref("email"),
  code = ref(""),
  input = ref(""),
  feedback = ref(""),
  pin = ref(""),
  repeat = ref("");
const labels = {
  login: ["Sign in", "প্রবেশ করুন"],
  register: ["Create account", "অ্যাকাউন্ট খুলুন"],
  forgot: ["Forgot password", "পাসওয়ার্ড ভুলে গেছেন"],
  reset: ["Reset password", "পাসওয়ার্ড বদলান"],
  change: ["Change password", "পাসওয়ার্ড পরিবর্তন"],
  verify: ["Verify contact", "যোগাযোগ যাচাই"],
};
const verified = computed(() =>
  channel.value === "email" ? p.emailVerified : p.phoneVerified,
);
const target = computed(() =>
  channel.value === "email" ? "demo@example.invalid" : "+880 1XX XXX XXXX",
);
function switchMode(m) {
  mode.value = m;
  feedback.value = code.value = input.value = pin.value = repeat.value = "";
}
function send() {
  code.value = String(Math.floor(100000 + Math.random() * 900000));
  feedback.value = "";
  input.value = "";
}
function submit() {
  const m = mode.value;
  if (["register", "verify", "forgot"].includes(m)) {
    if (!code.value) return send();
    if (
      input.value.replace(/[০-৯]/g, (n) => "০১২৩৪৫৬৭৮৯".indexOf(n)) !==
      code.value
    ) {
      feedback.value = t("Enter the displayed code.", "দেখানো কোডটি লিখুন।");
      return;
    }
    if (m === "forgot") return switchMode("reset");
    if (channel.value === "email") p.emailVerified = true;
    else p.phoneVerified = true;
    if (m === "register") p.name = alias.value || "Demo customer";
  }
  if (["reset", "change"].includes(m)) {
    if (pin.value !== repeat.value) {
      feedback.value = t(
        "The sample passwords must match.",
        "দুটি নমুনা পাসওয়ার্ড এক হতে হবে।",
      );
      return;
    }
    s.notify(
      t(
        "Password change simulated. No password saved.",
        "পরিবর্তন দেখানো হয়েছে। পাসওয়ার্ড সংরক্ষণ হয়নি।",
      ),
    );
  } else s.signed = true;
  switchMode("login");
}
</script>
<template>
  <div class="identity">
    <div v-if="s.signed && mode === 'login'">
      <div class="row">
        <button class="outline" @click="switchMode('verify')">
          <BadgeCheck />{{
            t("Verify email or mobile", "ইমেইল বা মোবাইল যাচাই")
          }}</button
        ><button @click="switchMode('change')">
          <KeyRound />{{ t(...labels.change) }}
        </button>
      </div>
      <p>
        {{ t("Email", "ইমেইল") }} {{ p.emailVerified ? "✓" : "—" }} ·
        {{ t("Mobile", "মোবাইল") }} {{ p.phoneVerified ? "✓" : "—" }}
      </p>
      <div class="support">
        <label
          ><input type="checkbox" v-model="p.member" />
          {{ t("Rewards membership", "সদস্যপদ") }}</label
        >
        <p>
          {{ t("Member discount", "সদস্য ছাড়") }} {{ $l(db.settings.member) }}% ·
          {{ t("Points earned", "অর্জিত পয়েন্ট") }}
          {{
            $l(
              s.orders
                .filter((o) => o.member && o.paid && !o.refunded)
                .reduce((a, o) => a + Math.floor(o.total / 100), 0),
            )
          }}
        </p>
        <small>{{
          t(
            "One point per ৳100 per completed order. Coupons replace member discounts.",
            "প্রতি সম্পন্ন অর্ডারে প্রতি ১০০ টাকায় ১ পয়েন্ট। কুপন দিলে সদস্য ছাড় প্রযোজ্য নয়।",
          )
        }}</small>
      </div>
      <details>
        <summary>
          {{ t("Communication preferences", "যোগাযোগের পছন্দ") }}
        </summary>
        <label
          v-for="[k, en, bn] in [
            ['emailAlerts', 'Email', 'ইমেইল'],
            ['sms', 'SMS', 'এসএমএস'],
            ['newsletter', 'Newsletter', 'নিউজলেটার'],
          ]"
          ><input type="checkbox" v-model="p[k]" /> {{ t(en, bn) }}</label
        >
        <p>
          {{
            t(
              "Delivery previews appear in this browser only.",
              "বার্তার নমুনা শুধু এই ব্রাউজারে দেখা যাবে।",
            )
          }}
        </p>
      </details>
      <button class="my-4" @click="p.deletion = !p.deletion">
        {{
          p.deletion
            ? t("Withdraw deletion request", "মুছে ফেলার আবেদন প্রত্যাহার")
            : t("Request account deletion", "অ্যাকাউন্ট মুছতে আবেদন")
        }}
      </button>
    </div>
    <form v-else @submit.prevent="submit" autocomplete="off">
      <h2>{{ t(...labels[mode]) }}</h2>
      <p>
        {{
          t(
            "One fictional profile. This simulates sign-in and verification. Never enter real credentials.",
            "একটি কাল্পনিক প্রোফাইল। প্রবেশ ও যাচাইয়ের নমুনা। আসল পাসওয়ার্ড দেবেন না।",
          )
        }}
      </p>
      <label v-if="mode === 'register'"
        >{{ t("Nickname", "ডাকনাম")
        }}<input v-model.trim="alias" required maxlength="32"
      /></label>
      <template v-if="['register', 'verify', 'forgot'].includes(mode)">
        <div class="flex gap-3">
          <button
            v-for="c in ['email', 'mobile']"
            type="button"
            :class="channel === c ? 'primary' : 'outline'"
            @click="
              channel = c;
              code = input = '';
            "
          >
            <component :is="c === 'email' ? Mail : Smartphone" />{{
              c === "email" ? t("Email", "ইমেইল") : t("Mobile", "মোবাইল")
            }}
          </button>
        </div>
        <p>{{ target }} {{ verified ? "✓" : "" }}</p>
        <label v-if="code"
          >{{ t("Sample code", "নমুনা কোড") }} · {{ $l(code)
          }}<input
            inputmode="numeric"
            v-model.trim="input"
            maxlength="6"
            required
        /></label>
        <button v-if="code" class="mb-4" type="button" @click="send">
          {{ t("Generate again", "নতুন কোড নিন") }}
        </button>
      </template>
      <template v-if="mode === 'reset' || mode === 'change'">
        <label
          >{{ t("New sample password", "নতুন নমুনা পাসওয়ার্ড")
          }}<input
            type="password"
            autocomplete="new-password"
            v-model="pin"
            minlength="8"
            required
        /></label>
        <label
          >{{ t("Repeat sample password", "নমুনা পাসওয়ার্ড আবার লিখুন")
          }}<input
            type="password"
            autocomplete="new-password"
            v-model="repeat"
            required /></label
      ></template>
      <p role="alert" v-if="feedback">{{ feedback }}</p>
      <button class="primary">
        <ShieldCheck />{{
          mode === "login"
            ? t("Sign in as demo customer", "ডেমো গ্রাহক হিসেবে প্রবেশ করুন")
            : ["verify", "register", "forgot"].includes(mode)
              ? code
                ? t("Verify", "যাচাই করুন")
                : t("Generate sample code", "নমুনা কোড নিন")
              : t("Confirm change", "পরিবর্তন নিশ্চিত করুন")
        }}
      </button>
      <div class="row mt-5">
        <template v-if="mode === 'login'"
          ><button type="button" @click="switchMode('register')">
            {{ t(...labels.register) }}</button
          ><button type="button" @click="switchMode('forgot')">
            {{ t(...labels.forgot) }}
          </button></template
        >
        <button v-else type="button" @click="switchMode('login')">
          {{ t("Back", "ফিরুন") }}
        </button>
      </div>
    </form>
  </div>
</template>
