import { access, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const force = process.argv.includes('--force');
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.resolve(scriptDir, '../public/art/emoji');
const baseUrl = 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets';

const assets = [
  ['Door', 'door_3d.png'],
  ['Window', 'window_3d.png'],
  ['Key', 'key_3d.png'],
  ['Chair', 'chair_3d.png'],
  ['Light bulb', 'light_bulb_3d.png'],
  ['Bathtub', 'bathtub_3d.png'],
  ['Toothbrush', 'toothbrush_3d.png'],
  ['Shower', 'shower_3d.png'],
  ['Croissant', 'croissant_3d.png'],
  ['Bread', 'bread_3d.png'],
  ['Cheese wedge', 'cheese_wedge_3d.png'],
  ['Egg', 'egg_3d.png'],
  ['Fish', 'fish_3d.png'],
  ['Droplet', 'droplet_3d.png'],
  ['Glass of milk', 'glass_of_milk_3d.png'],
  ['Pizza', 'pizza_3d.png'],
  ['Hamburger', 'hamburger_3d.png'],
  ['Green salad', 'green_salad_3d.png'],
  ['Sandwich', 'sandwich_3d.png'],
  ['Beverage box', 'beverage_box_3d.png'],
  ['Birthday cake', 'birthday_cake_3d.png'],
  ['Label', 'label_3d.png'],
  ['Receipt', 'receipt_3d.png'],
  ['T-shirt', 't-shirt_3d.png'],
  ['Jeans', 'jeans_3d.png'],
  ['Mans shoe', 'mans_shoe_3d.png'],
  ['Handbag', 'handbag_3d.png'],
  ['Credit card', 'credit_card_3d.png'],
  ['Dollar banknote', 'dollar_banknote_3d.png'],
  ['Coin', 'coin_3d.png'],
  ['Currency exchange', 'currency_exchange_3d.png'],
  ['Basket', 'basket_3d.png'],
  ['Shopping bags', 'shopping_bags_3d.png'],
  ['Necktie', 'necktie_3d.png'],
  ['Name badge', 'name_badge_3d.png'],
  ['Bullet train', 'bullet_train_3d.png'],
  ['Oncoming taxi', 'oncoming_taxi_3d.png'],
  ['Bicycle', 'bicycle_3d.png'],
  ['Automobile', 'automobile_3d.png'],
  ['Metro', 'metro_3d.png'],
  ['Admission tickets', 'admission_tickets_3d.png'],
  ['Hotel', 'hotel_3d.png'],
  ['Identification card', 'identification_card_3d.png'],
  ['World map', 'world_map_3d.png'],
  ['Left arrow', 'left_arrow_3d.png'],
  ['Down arrow', 'down_arrow_3d.png'],
  ['Right arrow', 'right_arrow_3d.png'],
  ['Up arrow', 'up_arrow_3d.png'],
  ['Motorway', 'motorway_3d.png'],
  ['Bridge at night', 'bridge_at_night_3d.png'],
  ['Deciduous tree', 'deciduous_tree_3d.png'],
  ['Disappointed face', 'disappointed_face_3d.png'],
  ['Magnifying glass tilted left', 'magnifying_glass_tilted_left_3d.png'],
  ['Face with head-bandage', 'face_with_head-bandage_3d.png'],
  ['Face with thermometer', 'face_with_thermometer_3d.png'],
  ['Face with medical mask', 'face_with_medical_mask_3d.png'],
  ['Pill', 'pill_3d.png'],
  ['Stethoscope', 'stethoscope_3d.png'],
  ['Hospital', 'hospital_3d.png'],
  ['Ambulance', 'ambulance_3d.png'],
  ['Adhesive bandage', 'adhesive_bandage_3d.png'],
  ['Warning', 'warning_3d.png'],
  ['Oncoming police car', 'oncoming_police_car_3d.png'],
  ['Fire', 'fire_3d.png'],
  ['No entry', 'no_entry_3d.png'],
  ['Collision', 'collision_3d.png'],
  ['Office building', 'office_building_3d.png'],
  ['Handshake', 'handshake_3d.png'],
  ['E-mail', 'e-mail_3d.png'],
  ['Desktop computer', 'desktop_computer_3d.png'],
  ['Page facing up', 'page_facing_up_3d.png'],
  ['Printer', 'printer_3d.png'],
  ['Beach with umbrella', 'beach_with_umbrella_3d.png'],
  ['Soccer ball', 'soccer_ball_3d.png'],
  ['Basketball', 'basketball_3d.png'],
  ['Tennis', 'tennis_3d.png'],
  ['Musical notes', 'musical_notes_3d.png'],
  ['Guitar', 'guitar_3d.png'],
  ['Party popper', 'party_popper_3d.png'],
  ['Fork and knife with plate', 'fork_and_knife_with_plate_3d.png'],
  ['People hugging', 'people_hugging_3d.png'],
  ['Kitchen knife', 'kitchen_knife_3d.png'],
  ['Hot pepper', 'hot_pepper_3d.png'],
  ['Coat', 'coat_3d.png'],
  ['Dress', 'dress_3d.png'],
  ['Billed cap', 'billed_cap_3d.png'],
  ['Counterclockwise arrows button', 'counterclockwise_arrows_button_3d.png'],
  ['Broken chain', 'broken_chain_3d.png'],
  ['Cross mark', 'cross_mark_3d.png'],
  ['Hourglass done', 'hourglass_done_3d.png'],
  ['Horizontal traffic light', 'horizontal_traffic_light_3d.png'],
  ['Fuel pump', 'fuel_pump_3d.png'],
  ['P button', 'p_button_3d.png'],
  ['Airplane departure', 'airplane_departure_3d.png'],
  ['Ring', 'ring_3d.png'],
  ['Baby bottle', 'baby_bottle_3d.png'],
  ['Hiking boot', 'hiking_boot_3d.png'],
  ['Camping', 'camping_3d.png'],
  ['Fishing pole', 'fishing_pole_3d.png'],
  ['Mountain', 'mountain_3d.png'],
  ['Tent', 'tent_3d.png'],
  ['Battery', 'battery_3d.png'],
  ['Electric plug', 'electric_plug_3d.png'],
  ['Antenna bars', 'antenna_bars_3d.png'],
  ['Globe with meridians', 'globe_with_meridians_3d.png'],
  ['Clockwise vertical arrows', 'clockwise_vertical_arrows_3d.png'],
  ['Floppy disk', 'floppy_disk_3d.png'],
  ['Microbe', 'microbe_3d.png'],
  ['Keyboard', 'keyboard_3d.png'],
  ['Headphone', 'headphone_3d.png'],
  ['Performing arts', 'performing_arts_3d.png'],
  ['Classical building', 'classical_building_3d.png'],
  ['Microphone', 'microphone_3d.png'],
  ['Clapper board', 'clapper_board_3d.png'],
  ['Cloud with rain', 'cloud_with_rain_3d.png'],
  ['Cloud', 'cloud_3d.png'],
  ['Leaf fluttering in wind', 'leaf_fluttering_in_wind_3d.png'],
  ['Cloud with snow', 'cloud_with_snow_3d.png'],
  ['Cloud with lightning', 'cloud_with_lightning_3d.png'],
  ['Gloves', 'gloves_3d.png'],
  ['Closed umbrella', 'closed_umbrella_3d.png'],
  ['One-piece swimsuit', 'one-piece_swimsuit_3d.png'],
  ['Broken heart', 'broken_heart_3d.png'],
  ['Hammer and wrench', 'hammer_and_wrench_3d.png'],
];

await mkdir(outputDir, { recursive: true });

let downloaded = 0;
let skipped = 0;
const failed = [];

for (const [source, file] of assets) {
  const target = path.join(outputDir, file);

  if (!force) {
    try {
      await access(target);
      skipped += 1;
      continue;
    } catch {
      // Missing: download it.
    }
  }

  const url = `${baseUrl}/${encodeURIComponent(source)}/3D/${encodeURIComponent(file)}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    await writeFile(target, buffer);
    downloaded += 1;
    console.log(`OK   ${file}`);
  } catch (error) {
    failed.push(`${file} (${source}): ${error.message}`);
    console.error(`FAIL ${file} (${source})`);
  }
}

console.log(`\nFluent Emoji: ${downloaded} descargados, ${skipped} ya existían, ${failed.length} fallaron.`);

if (failed.length > 0) {
  console.error('\nFallos:');
  for (const item of failed) {
    console.error(`- ${item}`);
  }
  process.exitCode = 1;
}
