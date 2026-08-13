import json
from channels.generic.websocket import AsyncWebsocketConsumer

class MeetingConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")

        # Reject anonymous/unauthenticated socket requests
        if not self.user or self.user.is_anonymous:
            await self.close()
            return

        self.room_name = self.scope["url_route"]["kwargs"]["room_name"]
        self.room_group_name = f"meeting_{self.room_name}"

        # Join meeting signaling group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, "room_group_name"):
            # Leave room group
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            return

        # We relay the signal data (SDP Offer/Answer or ICE Candidate)
        signal_data = data.get("signal")
        if not signal_data:
            return

        # Broadcast the signaling packet to the room group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "meeting_signal",
                "sender_id": self.user.id,
                "signal": signal_data
            }
        )

    async def meeting_signal(self, event):
        # Relay signaling packet ONLY to the other peer(s)
        if event["sender_id"] != self.user.id:
            await self.send(text_data=json.dumps({
                "sender_id": event["sender_id"],
                "signal": event["signal"]
            }))
