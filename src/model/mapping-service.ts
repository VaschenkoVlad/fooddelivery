import { DeliveryParticipant } from './delivery-participant.js';

/** Імітація картографічної служби: зовнішньої служби не викликає (принцип III). */
export class MappingService {
    getRouteDetails(origin: string, destination: string): string {
        const from = DeliveryParticipant.requireText(origin, 'Початкова адреса');
        const to = DeliveryParticipant.requireText(destination, 'Адреса призначення');
        const details = 'Імітований маршрут: ' + from + ' → ' + to;
        console.log(details + '. Зовнішня картографічна служба не використовується.');
        return details;
    }
}
