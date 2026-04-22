<script lang="ts" setup>
const teamName = ref<string>('TEAM NAME');
const teamScore = ref<number>(100);

const round_list = ref(['Round 1 (TYPE)', 'Round 2 (TYPE)', 'Round 3 (TYPE)', 'Round 4 (TYPE)']);
const round_value = ref('Round 1 (TYPE)');

const file_upload = ref(null);

const socket_connected = ref<boolean>(false);

const type = ref('top_survey');

const ping = ref<number>(0);

const getPingColor = (ms: number) => {
  if (ms < 1) return 'text-gray-400 bg-gray-900/40';
  if (ms < 50) return 'text-green-400 bg-green-900/40';
  if (ms < 150) return 'text-yellow-400 bg-yellow-900/40';
  return 'text-red-400 bg-red-900/40';
};
</script>

<template>
  <div class="min-h-screen bg-gray-800">
    <UContainer >
      <div class="flex flex-col gap-5 py-5">
        <div class="base-container text-white" hidden>
          <div>title</div>
          <div>connection</div>
        </div>

        <!-- STATUS -->
        <div class="base-container bg-gray-600 text-white p-4 rounded-lg" hidden>
          <div class="flex flex-col items-center justify-center">
            <span>Screen</span>
            <span>-</span>
          </div>
          <div class="flex flex-col items-center justify-center">
            <span>Active Team</span>
            <span class="uppercase">Team A</span>
          </div>
          <div class="flex flex-col items-center justify-center">
            <span>Strikes</span>
            <span>0/3</span>
          </div>
          <div class="flex flex-col items-center justify-center">
            <span>Bank Point</span>
            <span>0</span>
          </div>
        </div>

        <!-- TEAM CONTROL-->
        <div class="grid grid-cols-3 gap-4">
          <div class="flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
            <div class="grid grid-cols-2 gap-2">
              <UInput v-model="teamName" size="xl" />
              <UInputNumber v-model="teamScore"  size="xl"/>
            </div>
            <USeparator />
            <div v-if="type === 'main_game'" class="grid grid-cols-4 gap-2 place-items-center">
              <UIcon name="i-lucide-x" class="size-10 text-red-500" />
              <UIcon name="i-lucide-x" class="size-10 text-red-500" />
              <UIcon name="i-lucide-x" class="size-10" />
              <div class="w-full h-full grid grid-cols-2 gap-2">
                <UButton size="xs" variant="subtle" icon="i-lucide-minus" class="w-full h-full justify-center" />
                <UButton size="xs" variant="subtle" icon="i-lucide-plus" class="w-full h-full justify-center" />
              </div>
              <UButton size="lg" color="error" class="col-span-3 w-full justify-center" label="Get Strike"/>
              <UButton size="lg" color="warning" class="w-full justify-center" label="Reset"/>
              <USeparator class="col-span-4" />
              <UButton size="xl" color="success" class="col-span-4 w-full justify-center" label="Get Points"/>
            </div>
            <div v-if="type === 'top_survey'" class="grid grid-cols-2 h-full gap-2">
              <UButton size="xl" color="primary" icon="i-lucide-check" class="w-full h-full justify-center" />
              <UButton size="xl" color="error" icon="i-lucide-x" class="w-full h-full justify-center" />
            </div>
            <UIcon name="i-lucide-lightbulb" class="size-full" />
          </div>

          <div class="flex flex-col gap-4">
            <div class="grid grid-cols-5 gap-2 bg-gray-600 text-white p-4 rounded-lg">
              <!-- <div class="col-span-5">
                <UFileUpload
                  v-model="file_upload"
                  label="Upload question set here"
                  layout="list"
                  position="inside"
                />
              </div> -->
              <div class="col-span-5 flex justify-between items-center align-middle">
                <span class="text-white/50">game1.json</span>
                <UButton size="xs" color="info" label="Load Question Set" />
              </div>
              <USeparator class="col-span-5" />
              <UButton icon="i-lucide-chevron-left" class="col-span-1 w-full justify-center"/>
              <USelect class="col-span-3" v-model="round_value" :items="round_list" />
              <UButton icon="i-lucide-chevron-right" class="col-span-1 w-full justify-center"/>
              <UButton size="xs" color="info" class="col-span-5 w-full justify-center" label="Home Screen" />
              <USeparator class="col-span-5" />
              <div class="col-span-5 flex gap-5">
                <div class="flex-1 flex flex-col gap-2">
                  <span class="text-xs text-center">Title Music</span>
                  <div class="flex gap-2">
                    <UButton icon="i-lucide-play" size="xs" class="flex-1 w-full justify-center" />
                    <UButton icon="i-lucide-pause" color="error" size="xs" class="flex-1 w-full justify-center" disabled/>
                  </div>
                </div>
                <div class="flex-1 flex flex-col gap-2">
                  <span class="text-xs text-center">Guest Music</span>
                  <div class="flex gap-2">
                    <UButton icon="i-lucide-play" size="xs" class="flex-1 w-full justify-center" />
                    <UButton icon="i-lucide-pause" color="error" size="xs" class="flex-1 w-full justify-center" disabled/>
                  </div>
                </div>
              </div>
            </div>
            <div class="flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
              <span class="font-bold text-2xl text-center">{{round_value}}</span>
              <USeparator />
              <div class="flex flex-col gap-2 bg-green-500 p-4 rounded-lg">
                <div class="flex items-center justify-center align-center gap-2">
                  <span class="font-bold text-center">{{ type === 'main_game' ? 'Bank' : '' }} Points</span>
                  <span>(x1)</span>
                </div>
                <span class="font-bold text-5xl text-center">45</span>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
            <div class="grid grid-cols-2 gap-2">
              <UInput v-model="teamName" size="xl" />
              <UInputNumber v-model="teamScore"  size="xl"/>
            </div>
            <USeparator />
            <div v-if="type === 'main_game'" class="grid grid-cols-4 gap-2 place-items-center">
              <UIcon name="i-lucide-x" class="size-10 text-red-500" />
              <UIcon name="i-lucide-x" class="size-10 text-red-500" />
              <UIcon name="i-lucide-x" class="size-10" />
              <div class="w-full h-full grid grid-cols-2 gap-2">
                <UButton size="xs" variant="subtle" icon="i-lucide-minus" class="w-full h-full justify-center" />
                <UButton size="xs" variant="subtle" icon="i-lucide-plus" class="w-full h-full justify-center" />
              </div>
              <UButton size="lg" color="error" class="col-span-3 w-full justify-center" label="Get Strike"/>
              <UButton size="lg" color="warning" class="w-full justify-center" label="Reset"/>
              <USeparator class="col-span-4" />
              <UButton size="xl" color="success" class="col-span-4 w-full justify-center" label="Get Points"/>
            </div>
            <div v-if="type === 'top_survey'" class="grid grid-cols-2 h-full gap-2">
              <UButton size="xl" color="primary" icon="i-lucide-check" class="w-full h-full justify-center" />
              <UButton size="xl" color="error" icon="i-lucide-x" class="w-full h-full justify-center" />
            </div>
            <UIcon name="i-lucide-lightbulb" class="size-full" />
          </div>

        </div>

        <div class="grid grid-cols-3 gap-4">
          <div v-if="type === 'main_game'" class="col-span-2 flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
            <div class="flex flex-col gap-2 bg-gray-400/50 text-white p-4 rounded-lg">
              <div class="flex justify-between">
                <span class="text-sm">Question :</span>
                <UButton size="xs" variant="subtle" icon="i-lucide-eye"/>
              </div>
              <span class="text-lg text-amber-300">Sebutkan tempat berlibur favorit keluarga Indonesia!</span>
            </div>
            <div name="answer" class="grid grid-rows-3 grid-flow-col auto-rows-fr gap-2">
              <div class="flex justify-between bg-green-500 text-white text-lg font-bold p-3 rounded-lg uppercase">
                <span>Bali</span>
                <span>45</span>
              </div>
              <div class="flex justify-between bg-gray-500 text-white text-lg font-bold p-3 rounded-lg uppercase">
                <span>Bandung</span>
                <span>32</span>
              </div>
              <div class="flex justify-between bg-gray-500 text-white text-lg font-bold p-3 rounded-lg uppercase">
                <span>Yogyakarta</span>
                <span>18</span>
              </div>
              <div class="flex justify-between bg-gray-500 text-white text-lg font-bold p-3 rounded-lg uppercase">
                <span>Jakarta</span>
                <span>12</span>
              </div>
              <div class="flex justify-between bg-gray-500 text-white text-lg font-bold p-3 rounded-lg uppercase">
                <span>Malang</span>
                <span>8</span>
              </div>
              <div class="flex justify-between bg-gray-500 text-white text-lg font-bold p-3 rounded-lg uppercase">
                <span>Lombok</span>
                <span>5</span>
              </div>
            </div>
          </div>

          <div v-if="type === 'top_survey'" class="col-span-2 flex flex-col gap-2 bg-gray-600 text-white p-4 rounded-lg">
            <div class="flex flex-col gap-2 bg-gray-400/50 text-white p-4 rounded-lg">
              <div class="flex justify-between">
                <span class="text-sm">Question :</span>
                <UButton size="xs" variant="subtle" icon="i-lucide-eye"/>
              </div>
              <span class="text-lg text-amber-300">Sebutkan tempat berlibur favorit keluarga Indonesia!</span>
            </div>
            <div name="answer" class="flex gap-2 h-full w-full">
              <div class="relative flex-1 flex justify-between items-center bg-green-900/50 font-bold text-lg w-full h-full p-3 rounded-lg uppercase">
                <span class="absolute top-3 left-3 text-white/50 text-2xl">#1</span>
                <span>Bali</span>
                <span>45</span>
              </div>
              <div class="flex-1 flex flex-col gap-1">
                <div class="flex justify-between bg-gray-500 text-white text-xs font-bold p-2 rounded-lg uppercase">
                  <span>Bandung</span>
                  <span>32</span>
                </div>
                <div class="flex justify-between bg-gray-500 text-white text-xs font-bold p-2 rounded-lg uppercase">
                  <span>Yogyakarta</span>
                  <span>18</span>
                </div>
                <div class="flex justify-between bg-gray-500 text-white text-xs font-bold p-2 rounded-lg uppercase">
                  <span>Jakarta</span>
                  <span>12</span>
                </div>
                <div class="flex justify-between bg-gray-500 text-white text-xs font-bold p-2 rounded-lg uppercase">
                  <span>Malang</span>
                  <span>8</span>
                </div>
                <div class="flex justify-between bg-gray-500 text-white text-xs font-bold p-2 rounded-lg uppercase">
                  <span>Lombok</span>
                  <span>5</span>
                </div>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-4 bg-gray-600 text-white p-4 rounded-lg">
            <div class="flex justify-between gap-2">
              <div class="flex items-center gap-2 px-4 py-2 rounded-lg" :class="[ socket_connected ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300' ]">
                <UIcon :name="socket_connected ? 'i-lucide-wifi' : 'i-lucide-wifi-off'" class="size-5" />
                <span class="font-bold">{{ socket_connected ? 'Connected' : 'Disconnected' }}</span>
              </div>
              <div class="flex items-center gap-2 px-4 py-2 rounded-lg" :class="getPingColor(ping)">
                <span>{{ ping }}ms</span>
              </div>
            </div>
            <UButton size="xl" color="success" class="col-span-3 w-full justify-center" label="Reset Buzzer"/>
            <div class="flex h-full">
              <div class="flex-1 flex flex-col h-full gap-4">
                <UButton size="xl" color="success" class="w-full h-full justify-center" :label="teamName + 'Buzzer'"/>
                <UButton size="xl" color="success" class="w-full justify-center" :label="teamName + 'Buzzer'"/>
              </div>
              <div class="flex-none h-full">
                <USeparator orientation="vertical" class="h-full px-2" />
              </div>
              <div class="flex-1 flex flex-col h-full gap-4">
                <UButton size="xl" color="success" class="w-full h-full justify-center" :label="teamName + 'Buzzer'"/>
                <UButton size="xl" color="success" class="w-full justify-center" :label="teamName + 'Buzzer'"/>
              </div>
            </div>
          </div>
        </div>
      </div>
    </UContainer>
  </div>
</template>

<style scoped>
@reference "tailwindcss";

.base-container {
  @apply flex justify-between items-center
}
</style>
