import type { SourceId, TipId } from './sources';
import type { Vessel } from './warmup';

export type ThingId = 'fridge' | 'drinks' | 'icecream' | 'dairy' | 'car' | 'doors' | 'washing' | 'shop' | 'floor' | 'draft';

export interface Thing {
  id: ThingId;
  name: string;
  question: string;
  /** The short answer during the cold window. The sourced tips below it carry the details. */
  answer: string;
  tips: TipId[];
  vessels: Vessel['id'][];
}

const thing = (id: ThingId, name: string, question: string, answer: string, tips: TipId[], vessels: Vessel['id'][] = []): Thing => ({ id, name, question, answer, tips, vessels });

/** The cold things people meet at home and in town. */
export const THINGS: Thing[] = [
  thing('fridge', 'Fridge and freezer', 'Can I reach into the fridge?', 'With gloves on.', ['fridge', 'rinse']),
  thing('drinks', 'Cold drinks', 'Can I drink this?', 'Once it is as warm as the room.', ['room', 'straw', 'sip'], ['glass', 'can', 'bottle', 'pitcher']),
  thing('dairy', 'Milk and yogurt', 'Can I have milk or yogurt?', 'Warm it up. Do not wait for it.', ['room', 'twoHours', 'warmFood'], ['milk', 'yogurt']),
  thing('icecream', 'Ice cream', 'Can I have ice cream?', 'Save it for after the window.', ['room', 'sip']),
  thing('car', 'The car', 'Can I get in the car?', 'Gloves before the door handle.', ['doors', 'wheel', 'vents']),
  thing('doors', 'Doors, mailbox, railings', 'Can I touch metal outside?', 'With gloves on.', ['doors', 'rails']),
  thing('washing', 'Washing hands and dishes', 'Can I wash my hands?', 'With warm water.', ['wash', 'tooHot']),
  thing('shop', 'Grocery store', 'Can I go shopping?', 'Bring gloves for the cold aisles.', ['aisle', 'fridge']),
  thing('floor', 'Cold floors', 'Can I walk barefoot?', 'Wear socks.', ['floor']),
  thing('draft', 'Drafts and vents', 'Can I sit here?', 'Away from the cold air.', ['drafts', 'vents']),
];

export interface Task {
  id: string;
  text: string;
  sources: SourceId[];
}

/** For the evening before an infusion, because cold can start to bother within hours of it. */
export const PREP: Task[] = [
  { id: 'bag', text: 'Pack for the ride home: hat, gloves, a scarf and warm socks.', sources: ['ons', 'medlineplus'] },
  { id: 'gloves', text: 'Put a pair of gloves next to the fridge.', sources: ['ons'] },
  { id: 'water', text: 'Leave a pitcher of water on the counter overnight.', sources: ['medlineplus'] },
  { id: 'straws', text: 'Find the straws.', sources: ['chemocare', 'msk'] },
  { id: 'meals', text: 'Plan meals that are served warm.', sources: ['mdanderson'] },
];
