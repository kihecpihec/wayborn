<Frame name="On an adventure" y={1100} flex="row" gap={60}>
  <Frame name="05 · Walking" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "659a1870be80116d073a7b079f1e585a6c568edf"
      }
    ]} />
    <Frame name="Goals note" x={18} y={146} w={120} h={54}>
      <Rectangle name="Paper" w={120} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "52068730b183ea244f9caf26b947bbdf6c880a6c"
        }
      ]} />
      <Text x={16} y={19} w={52} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Goals</Text>
      <Frame name="Ready to collect" x={76} y={19} flex="row" w={26} h={22} justify="center" items="center" bg="#C23B3B" rounded={4}>
        <Text color="#FFFFFF" font="Signika" weight="bold" lineHeight={18}>1</Text>
      </Frame>
    </Frame>
    <Frame name="Numbers sign" x={14} y={62} w={362} h={88}>
      <Rectangle name="Board" w={362} h={88} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f57b6cf60fcea09ee7f0fc52605e0efd52e64cd7"
        }
      ]} />
      <Text x={16} y={24} w={114} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>2.10 km</Text>
      <Text x={16} y={58} w={110} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Distance</Text>
      <Text x={146} y={24} w={100} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>24:08</Text>
      <Text x={146} y={58} w={100} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Active time</Text>
      <Rectangle name="Walk" x={288} y={19} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
        }
      ]} />
      <Text x={256} y={58} w={100} color="#33191F" font="Signika" weight="bold" textAlign="center" lineHeight={18}>Walk</Text>
    </Frame>
    <Frame name="Leather pack" y={560} w={390} h={284}>
      <Rectangle name="Leather" y={24} w={390} h={260} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9dfdb2a3de4ee00aa4667461537076180a602904"
        }
      ]} />
    </Frame>
    <Frame name="Map style" x={328} y={452} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:layers" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Center on you" x={328} y={504} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:locate" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Unicorn" x={12} y={490} w={68} h={68}>
      <Rectangle name="Brass" y={4} w={64} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "dd341c04e8db086f054f6e4c320589471d47ac7e"
        }
      ]} />
      <Rectangle name="Comet" x={14} y={16} w={38} h={38} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
        }
      ]} />
      <Frame name="Trips left" x={45} flex="row" w={23} h={23} justify="center" items="center" bg="#FFCE51" stroke="#17131F" strokeWidth={2} rounded={12}>
        <Text color="#141821" font="Signika" weight="bold" lineHeight={18}>3</Text>
      </Frame>
    </Frame>
    <Frame name="GPS" x={20} y={594} flex="row" gap={9} items="center">
      <Rectangle name="Dot" w={10} h={10} bg="#9BE8B4" rounded={2} />
      <Text color="#9BE8B4" size={15} font="Signika" weight="bold" lineHeight={20}>Recording with good GPS</Text>
    </Frame>
    <Text x={20} y={615} w={350} color="#FFF6E4" size={22} font="Signika" weight="bold" lineHeight={28}>8 new places so far</Text>
    <Text x={20} y={643} w={350} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={19}>Estimated until your walk is confirmed.</Text>
    <Frame name="Pause" x={20} y={668} flex="row" w={218} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:pause" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Pause</Text>
    </Frame>
    <Frame name="Finish" x={248} y={668} flex="row" w={122} h={52} gap={10} justify="center" items="center" bg="#6E4227" rounded={14}>
      <Icon name="lucide:flag" size={20} color="#FFF6E4" />
      <Text color="#FFF6E4" size={18} font="Signika" weight="bold" lineHeight={23}>Finish</Text>
    </Frame>
    <Text x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
  <Frame name="06 · Close your loop" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "38d3654062980e33a54eae46e8210cbce4a697db"
      }
    ]} />
    <Frame name="Goals note" x={18} y={146} w={120} h={54}>
      <Rectangle name="Paper" w={120} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "52068730b183ea244f9caf26b947bbdf6c880a6c"
        }
      ]} />
      <Text x={16} y={19} w={52} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Goals</Text>
      <Frame name="Ready to collect" x={76} y={19} flex="row" w={26} h={22} justify="center" items="center" bg="#C23B3B" rounded={4}>
        <Text color="#FFFFFF" font="Signika" weight="bold" lineHeight={18}>1</Text>
      </Frame>
    </Frame>
    <Frame name="Numbers sign" x={14} y={62} w={362} h={88}>
      <Rectangle name="Board" w={362} h={88} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f57b6cf60fcea09ee7f0fc52605e0efd52e64cd7"
        }
      ]} />
      <Text x={16} y={24} w={114} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>2.10 km</Text>
      <Text x={16} y={58} w={110} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Distance</Text>
      <Text x={146} y={24} w={100} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>24:08</Text>
      <Text x={146} y={58} w={100} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Active time</Text>
      <Rectangle name="Walk" x={288} y={19} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
        }
      ]} />
      <Text x={256} y={58} w={100} color="#33191F" font="Signika" weight="bold" textAlign="center" lineHeight={18}>Walk</Text>
    </Frame>
    <Frame name="Leather pack" y={560} w={390} h={284}>
      <Rectangle name="Leather" y={24} w={390} h={260} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9dfdb2a3de4ee00aa4667461537076180a602904"
        }
      ]} />
    </Frame>
    <Frame name="Map style" x={328} y={452} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:layers" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Center on you" x={328} y={504} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:locate" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Unicorn" x={12} y={490} w={68} h={68}>
      <Rectangle name="Brass" y={4} w={64} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "dd341c04e8db086f054f6e4c320589471d47ac7e"
        }
      ]} />
      <Rectangle name="Comet" x={14} y={16} w={38} h={38} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
        }
      ]} />
      <Frame name="Trips left" x={45} flex="row" w={23} h={23} justify="center" items="center" bg="#FFCE51" stroke="#17131F" strokeWidth={2} rounded={12}>
        <Text color="#141821" font="Signika" weight="bold" lineHeight={18}>3</Text>
      </Frame>
    </Frame>
    <Frame name="GPS" x={20} y={594} flex="row" gap={9} items="center">
      <Rectangle name="Dot" w={10} h={10} bg="#9BE8B4" rounded={2} />
      <Text color="#9BE8B4" size={15} font="Signika" weight="bold" lineHeight={20}>Recording with good GPS</Text>
    </Frame>
    <Text x={20} y={615} w={350} color="#FFF6E4" size={22} font="Signika" weight="bold" lineHeight={28}>33 m to close your loop</Text>
    <Text x={20} y={643} w={350} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={19}>About 8,700 m² to capture</Text>
    <Frame name="Pause" x={20} y={668} flex="row" w={218} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:pause" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Pause</Text>
    </Frame>
    <Frame name="Finish" x={248} y={668} flex="row" w={122} h={52} gap={10} justify="center" items="center" bg="#6E4227" rounded={14}>
      <Icon name="lucide:flag" size={20} color="#FFF6E4" />
      <Text color="#FFF6E4" size={18} font="Signika" weight="bold" lineHeight={23}>Finish</Text>
    </Frame>
    <Text x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
  <Frame name="07 · Running" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "659a1870be80116d073a7b079f1e585a6c568edf"
      }
    ]} />
    <Frame name="Goals note" x={18} y={146} w={120} h={54}>
      <Rectangle name="Paper" w={120} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "52068730b183ea244f9caf26b947bbdf6c880a6c"
        }
      ]} />
      <Text x={16} y={19} w={52} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Goals</Text>
      <Frame name="Ready to collect" x={76} y={19} flex="row" w={26} h={22} justify="center" items="center" bg="#C23B3B" rounded={4}>
        <Text color="#FFFFFF" font="Signika" weight="bold" lineHeight={18}>1</Text>
      </Frame>
    </Frame>
    <Frame name="Numbers sign" x={14} y={62} w={362} h={88}>
      <Rectangle name="Board" w={362} h={88} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f57b6cf60fcea09ee7f0fc52605e0efd52e64cd7"
        }
      ]} />
      <Text x={16} y={24} w={114} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>4.20 km</Text>
      <Text x={16} y={58} w={110} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Distance</Text>
      <Text x={146} y={24} w={100} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>23:41</Text>
      <Text x={146} y={58} w={100} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Active time</Text>
      <Rectangle name="Run" x={288} y={19} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "ff1b872750e065564a13b821b95367eb78705288"
        }
      ]} />
      <Text x={256} y={58} w={100} color="#33191F" font="Signika" weight="bold" textAlign="center" lineHeight={18}>Run</Text>
    </Frame>
    <Frame name="Leather pack" y={560} w={390} h={284}>
      <Rectangle name="Leather" y={24} w={390} h={260} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9dfdb2a3de4ee00aa4667461537076180a602904"
        }
      ]} />
    </Frame>
    <Frame name="Map style" x={328} y={452} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:layers" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Center on you" x={328} y={504} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:locate" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Unicorn" x={12} y={490} w={68} h={68}>
      <Rectangle name="Brass" y={4} w={64} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "dd341c04e8db086f054f6e4c320589471d47ac7e"
        }
      ]} />
      <Rectangle name="Comet" x={14} y={16} w={38} h={38} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
        }
      ]} />
      <Frame name="Trips left" x={45} flex="row" w={23} h={23} justify="center" items="center" bg="#FFCE51" stroke="#17131F" strokeWidth={2} rounded={12}>
        <Text color="#141821" font="Signika" weight="bold" lineHeight={18}>3</Text>
      </Frame>
    </Frame>
    <Frame name="GPS" x={20} y={594} flex="row" gap={9} items="center">
      <Rectangle name="Dot" w={10} h={10} bg="#9BE8B4" rounded={2} />
      <Text color="#9BE8B4" size={15} font="Signika" weight="bold" lineHeight={20}>Recording with good GPS</Text>
    </Frame>
    <Text x={20} y={618} w={200} color="#FFF6E4" size={36} font="Jersey 20" lineHeight={41}>5:38 / km</Text>
    <Text x={160} y={630} w={100} color="#E8D0BA" size={17} font="Signika" weight={600} lineHeight={22}>Pace</Text>
    <Frame name="Pause" x={20} y={668} flex="row" w={218} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:pause" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Pause</Text>
    </Frame>
    <Frame name="Finish" x={248} y={668} flex="row" w={122} h={52} gap={10} justify="center" items="center" bg="#6E4227" rounded={14}>
      <Icon name="lucide:flag" size={20} color="#FFF6E4" />
      <Text color="#FFF6E4" size={18} font="Signika" weight="bold" lineHeight={23}>Finish</Text>
    </Frame>
    <Text x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
  <Frame name="08 · Weak GPS" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9958749b754b2bb6f0af00323a686d657f0238c4"
      }
    ]} />
    <Frame name="Goals note" x={18} y={146} w={120} h={54}>
      <Rectangle name="Paper" w={120} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "52068730b183ea244f9caf26b947bbdf6c880a6c"
        }
      ]} />
      <Text x={16} y={19} w={52} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Goals</Text>
      <Frame name="Ready to collect" x={76} y={19} flex="row" w={26} h={22} justify="center" items="center" bg="#C23B3B" rounded={4}>
        <Text color="#FFFFFF" font="Signika" weight="bold" lineHeight={18}>1</Text>
      </Frame>
    </Frame>
    <Frame name="Numbers sign" x={14} y={62} w={362} h={88}>
      <Rectangle name="Board" w={362} h={88} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f57b6cf60fcea09ee7f0fc52605e0efd52e64cd7"
        }
      ]} />
      <Text x={16} y={24} w={114} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>2.10 km</Text>
      <Text x={16} y={58} w={110} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Distance</Text>
      <Text x={146} y={24} w={100} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>24:08</Text>
      <Text x={146} y={58} w={100} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Active time</Text>
      <Rectangle name="Walk" x={288} y={19} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
        }
      ]} />
      <Text x={256} y={58} w={100} color="#33191F" font="Signika" weight="bold" textAlign="center" lineHeight={18}>Walk</Text>
    </Frame>
    <Frame name="Leather pack" y={560} w={390} h={284}>
      <Rectangle name="Leather" y={24} w={390} h={260} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9dfdb2a3de4ee00aa4667461537076180a602904"
        }
      ]} />
    </Frame>
    <Frame name="Map style" x={328} y={452} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:layers" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Center on you" x={328} y={504} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:locate" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Unicorn" x={12} y={490} w={68} h={68}>
      <Rectangle name="Brass" y={4} w={64} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "dd341c04e8db086f054f6e4c320589471d47ac7e"
        }
      ]} />
      <Rectangle name="Comet" x={14} y={16} w={38} h={38} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
        }
      ]} />
      <Frame name="Trips left" x={45} flex="row" w={23} h={23} justify="center" items="center" bg="#FFCE51" stroke="#17131F" strokeWidth={2} rounded={12}>
        <Text color="#141821" font="Signika" weight="bold" lineHeight={18}>3</Text>
      </Frame>
    </Frame>
    <Frame name="GPS" x={20} y={594} flex="row" gap={9} items="center">
      <Rectangle name="Dot" w={10} h={10} bg="#FFCE51" rounded={2} />
      <Text color="#FFCE51" size={15} font="Signika" weight="bold" lineHeight={20}>Weak GPS while recording</Text>
    </Frame>
    <Text x={20} y={618} w={330} color="#FFF6E4" size={17} font="Signika" weight={600} lineHeight={22}>Move to open sky. Missing distance won’t count.</Text>
    <Frame name="Pause" x={20} y={668} flex="row" w={218} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:pause" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Pause</Text>
    </Frame>
    <Frame name="Finish" x={248} y={668} flex="row" w={122} h={52} gap={10} justify="center" items="center" bg="#6E4227" rounded={14}>
      <Icon name="lucide:flag" size={20} color="#FFF6E4" />
      <Text color="#FFF6E4" size={18} font="Signika" weight="bold" lineHeight={23}>Finish</Text>
    </Frame>
    <Text x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
  <Frame name="09 · Paused" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "659a1870be80116d073a7b079f1e585a6c568edf"
      }
    ]} />
    <Frame name="Goals note" x={18} y={146} w={120} h={54}>
      <Rectangle name="Paper" w={120} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "52068730b183ea244f9caf26b947bbdf6c880a6c"
        }
      ]} />
      <Text x={16} y={19} w={52} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Goals</Text>
      <Frame name="Ready to collect" x={76} y={19} flex="row" w={26} h={22} justify="center" items="center" bg="#C23B3B" rounded={4}>
        <Text color="#FFFFFF" font="Signika" weight="bold" lineHeight={18}>1</Text>
      </Frame>
    </Frame>
    <Frame name="Numbers sign" x={14} y={62} w={362} h={88}>
      <Rectangle name="Board" w={362} h={88} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f57b6cf60fcea09ee7f0fc52605e0efd52e64cd7"
        }
      ]} />
      <Text x={16} y={24} w={114} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>2.10 km</Text>
      <Text x={16} y={58} w={110} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Distance</Text>
      <Text x={146} y={24} w={100} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>24:08</Text>
      <Text x={146} y={58} w={100} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Active time</Text>
      <Rectangle name="Walk" x={288} y={19} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
        }
      ]} />
      <Text x={256} y={58} w={100} color="#33191F" font="Signika" weight="bold" textAlign="center" lineHeight={18}>Walk</Text>
    </Frame>
    <Frame name="Leather pack" y={520} w={390} h={324}>
      <Rectangle name="Leather" y={24} w={390} h={300} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9dfdb2a3de4ee00aa4667461537076180a602904"
        }
      ]} />
    </Frame>
    <Rectangle name="Tent" x={22} y={562} w={64} h={56} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "939b546ab2023b7c98e13fc670ca250200a10279"
      }
    ]} />
    <Text x={102} y={554} w={160} color="#FFF6E4" size={30} font="Jersey 20" lineHeight={35}>Paused</Text>
    <Text x={280} y={554} w={90} color="#FFCE51" size={30} font="Jersey 20" textAlign="right" lineHeight={35}>03:12</Text>
    <Text x={102} y={590} w={268} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>{"Movement won’t count. Resume within\n15 m of this spot to keep your loop\nconnected."}</Text>
    <Frame name="Resume" x={20} y={668} flex="row" w={218} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:play" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Resume</Text>
    </Frame>
    <Frame name="Finish" x={248} y={668} flex="row" w={122} h={52} gap={10} justify="center" items="center" bg="#6E4227" rounded={14}>
      <Icon name="lucide:flag" size={20} color="#FFF6E4" />
      <Text color="#FFF6E4" size={18} font="Signika" weight="bold" lineHeight={23}>Finish</Text>
    </Frame>
    <Text x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
  <Frame name="10 · Finish?" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "659a1870be80116d073a7b079f1e585a6c568edf"
      }
    ]} />
    <Frame name="Numbers sign" x={14} y={62} w={362} h={88}>
      <Rectangle name="Board" w={362} h={88} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f57b6cf60fcea09ee7f0fc52605e0efd52e64cd7"
        }
      ]} />
      <Text x={16} y={24} w={114} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>2.10 km</Text>
      <Text x={16} y={58} w={110} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Distance</Text>
      <Text x={146} y={24} w={100} color="#33191F" size={30} font="Jersey 20" lineHeight={35}>24:08</Text>
      <Text x={146} y={58} w={100} color="#5C3423" font="Signika" weight={600} lineHeight={18}>Active time</Text>
      <Rectangle name="Walk" x={288} y={19} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
        }
      ]} />
      <Text x={256} y={58} w={100} color="#33191F" font="Signika" weight="bold" textAlign="center" lineHeight={18}>Walk</Text>
    </Frame>
    <Frame name="Leather pack" y={560} w={390} h={284}>
      <Rectangle name="Leather" y={24} w={390} h={260} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9dfdb2a3de4ee00aa4667461537076180a602904"
        }
      ]} />
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Shade" w={390} h={844} bg="#140A07B8" />
    <Frame name="Finish adventure?" x={24} y={300} w={342} h={262}>
      <Rectangle name="Shadow" x={6} y={6} w={336} h={256} bg="#0D060480" />
      <Rectangle name="Paper" w={336} h={256} bg="#FBEECB" stroke="#17131F" strokeWidth={2} />
      <Rectangle name="Lower edge" x={2} y={248} w={332} h={6} bg="#D9BD86" />
      <Rectangle name="Journal" x={20} y={20} w={52} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "45d938aca1c5b26c3892972d96143ce042115909"
        }
      ]} />
      <Text x={88} y={16} w={240} color="#33191F" size={27} font="Jersey 20" lineHeight={31}>Finish adventure?</Text>
      <Text x={88} y={48} w={230} color="#33191F" size={16} font="Signika" weight="bold" lineHeight={21}>2.1 km walk in 24 min</Text>
      <Text x={20} y={82} w={298} color="#5C3F3B" size={15} font="Signika" weight="medium" lineHeight={20}>Saved here first, then synced when online. You can’t resume after this.</Text>
      <Frame name="Finish adventure" x={20} y={132} flex="row" w={296} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
        <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Finish adventure</Text>
      </Frame>
      <Frame name="Cancel" x={20} y={192} flex="row" w={296} h={44} justify="center" items="center">
        <Text color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Cancel</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
  <Frame name="11 · Goals during an adventure" w={390} h={844} bg="#234636" rounded={44} overflow="hidden">
    <Rectangle name="Notice board scene" y={-1} w={390} h={846} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2fb9faeb476b3c5e27a0983d657d8827bc6e6a06"
      }
    ]} />
    <Text x={40} y={17} color="#FFFFFF" size={16} weight="bold">9:41</Text>
    <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
    <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
      <Icon name="ph:cell-signal-full-bold" size={17} color="#FFFFFF" />
      <Icon name="ph:wifi-high-bold" size={17} color="#FFFFFF" />
      <Icon name="ph:battery-full-fill" size={21} color="#FFFFFF" />
    </Frame>
    <Icon name="lucide:arrow-left" x={18} y={67} size={24} color="#FFFFFF" />
    <Text x={52} y={60} w={200} color="#FFFFFF" size={28} font="Signika" weight="bold" lineHeight={36}>Goals</Text>
    <Frame name="Completed goals" x={326} y={58} flex="row" w={44} h={44} justify="center" items="center" bg="#1D304D" rounded={22}>
      <Icon name="lucide:history" size={21} color="#F9FAFF" />
    </Frame>
    <Frame name="Sections" x={20} y={108} flex="row" w={350} h={44} items="center" p={3} bg="#1D304D" rounded={14}>
      <Frame name="Now" flex="row" w={114} h={38} justify="center" items="center" bg="#3B5272" rounded={11}>
        <Text color="#F9FAFF" size={16} font="Signika" weight="bold" lineHeight={20}>Now</Text>
      </Frame>
      <Frame name="Mastery" flex="row" w={114} h={38} justify="center" items="center" bg="#1D304D" rounded={11}>
        <Text color="#B8C9DD" size={16} font="Signika" weight="bold" lineHeight={20}>Mastery</Text>
      </Frame>
      <Frame name="Trials" flex="row" w={114} h={38} justify="center" items="center" bg="#1D304D" rounded={11}>
        <Text color="#B8C9DD" size={16} font="Signika" weight="bold" lineHeight={20}>Trials</Text>
      </Frame>
    </Frame>
    <Frame name="This walk counts after you finish" x={24} y={232} flex="row" w={342} h={46} gap={10} items="center" py={0} px={14} bg="#33191FD9" rounded={4}>
      <Icon name="lucide:footprints" size={19} color="#FFCE51" />
      <Text color="#FFFFFF" size={16} font="Signika" weight={600} lineHeight={21}>This walk counts after you finish.</Text>
    </Frame>
    <Frame name="Walk 3 km" x={24} y={292} w={171} h={138}>
      <Rectangle name="Paper" w={171} h={138} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "178e63f4e0062f16e239040bde216dcce25579aa"
        }
      ]} />
      <Rectangle name="Icon" x={127} y={40} w={28} h={28} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "fbc65c14b2fcff79788a2f3576c6632cf8b5b1a7"
        }
      ]} />
      <Text x={14} y={18} w={150} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Walk 3 km</Text>
      <Text x={14} y={43} w={110} color="#694743" font="Signika" weight={600} lineHeight={18}>6h 12m left</Text>
      <Rectangle name="Track" x={14} y={72} w={140} h={8} bg="#33191F2E" rounded={2} />
      <Rectangle name="Progress" x={14} y={72} w={98} h={8} bg="#A8621C" rounded={2} />
      <Text x={14} y={85} w={130} color="#33191F" size={15} font="Signika" weight="bold" lineHeight={20}>70%</Text>
      <Text x={14} y={106} w={150} color="#694743" font="Signika" weight={600} lineHeight={18}>40 XP  ·  10 coins</Text>
    </Frame>
    <Frame name="Explore 20 places" x={200} y={292} w={171} h={138}>
      <Rectangle name="Paper" w={171} h={138} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "db67802251d321af8c82f06b625acf21b3538ac1"
        }
      ]} />
      <Rectangle name="Icon" x={127} y={40} w={28} h={28} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "960f6c3ed4cd001701b9a2f84e60a6760fe47059"
        }
      ]} />
      <Text x={14} y={18} w={150} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Explore 20 places</Text>
      <Text x={14} y={43} w={110} color="#694743" font="Signika" weight={600} lineHeight={18}>6h 12m left</Text>
      <Rectangle name="Track" x={14} y={72} w={140} h={8} bg="#33191F2E" rounded={2} />
      <Rectangle name="Progress" x={14} y={72} w={105} h={8} bg="#2F6BB0" rounded={2} />
      <Text x={14} y={85} w={130} color="#33191F" size={15} font="Signika" weight="bold" lineHeight={20}>15 / 20</Text>
      <Text x={14} y={106} w={150} color="#694743" font="Signika" weight={600} lineHeight={18}>60 XP  ·  18 coins</Text>
    </Frame>
    <Frame name="Close a loop" x={24} y={438} w={171} h={138}>
      <Rectangle name="Paper" w={171} h={138} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "468d402a17c1d54b08d53c6fd34265e9f30f1da2"
        }
      ]} />
      <Rectangle name="Icon" x={127} y={40} w={28} h={28} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9d9d793fc8da7b16405928472ec24c37b2a8b5c7"
        }
      ]} />
      <Text x={14} y={18} w={150} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Close a loop</Text>
      <Text x={14} y={43} w={110} color="#694743" font="Signika" weight={600} lineHeight={18}>6h 12m left</Text>
      <Rectangle name="Track" x={14} y={72} w={140} h={8} bg="#33191F2E" rounded={2} />
      <Text x={14} y={85} w={130} color="#33191F" size={15} font="Signika" weight="bold" lineHeight={20}>0 / 1</Text>
      <Text x={14} y={106} w={150} color="#694743" font="Signika" weight={600} lineHeight={18}>80 XP  ·  10 coins</Text>
    </Frame>
    <Frame name="Explore on 5 days" x={200} y={438} w={171} h={138}>
      <Rectangle name="Paper" w={171} h={138} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "fff572f0f98d7ffd65e9d17eabe95362362bbb72"
        }
      ]} />
      <Rectangle name="Icon" x={127} y={40} w={28} h={28} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f2c6c7c0b02c5f938c96d099a88ac8ac16d73da8"
        }
      ]} />
      <Text x={14} y={18} w={150} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Explore on 5 days</Text>
      <Text x={14} y={43} w={110} color="#694743" font="Signika" weight={600} lineHeight={18}>4d 6h left</Text>
      <Rectangle name="Track" x={14} y={72} w={140} h={8} bg="#33191F2E" rounded={2} />
      <Rectangle name="Progress" x={14} y={72} w={84} h={8} bg="#B2512A" rounded={2} />
      <Text x={14} y={85} w={130} color="#33191F" size={15} font="Signika" weight="bold" lineHeight={20}>3 / 5</Text>
      <Text x={14} y={106} w={150} color="#694743" font="Signika" weight={600} lineHeight={18}>180 XP  ·  40 coins</Text>
    </Frame>
    <Frame name="Back to your adventure" x={12} y={740} w={366} h={64} bg="#3A2219" stroke="#E0B478" strokeWidth={2} strokeDash={[6, 6]} rounded={12}>
      <Rectangle name="Walk" x={14} y={14} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
        }
      ]} />
      <Text x={60} y={11} w={200} color="#FFF6E4" size={16} font="Signika" weight="bold" lineHeight={21}>Recording walk</Text>
      <Text x={60} y={33} w={200} color="#E8D0BA" font="Signika" weight="medium" lineHeight={18}>2.10 km  ·  24:08</Text>
      <Text x={280} y={21} w={70} color="#FFCE51" size={16} font="Signika" weight="bold" textAlign="right" lineHeight={21}>Return</Text>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
</Frame>