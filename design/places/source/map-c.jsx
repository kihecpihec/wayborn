<Frame name="When something is in the way" y={2100} flex="row" gap={60}>
  <Frame name="12 · Recording interrupted" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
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
    <Frame name="Leather pack" y={536} w={390} h={308}>
      <Rectangle name="Leather" y={24} w={390} h={284} bg="#3A2219" />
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
    <Rectangle name="Recording interrupted" x={28} y={584} w={52} h={56} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2e7d69670ae4b40ad8d11809956198189b20a737"
      }
    ]} />
    <Text x={104} y={566} w={272} color="#FFF6E4" size={27} font="Jersey 20" lineHeight={31}>Recording interrupted</Text>
    <Text x={104} y={598} w={266} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>Wayborn went into the background, so recording stopped. Time away never counts.</Text>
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
  <Frame name="13 · Wayborn closed during a walk" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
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
    <Frame name="Leather pack" y={466} w={390} h={378}>
      <Rectangle name="Leather" y={24} w={390} h={354} bg="#3A2219" />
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
    <Rectangle name="Journal" x={28} y={514} w={52} h={48} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "45d938aca1c5b26c3892972d96143ce042115909"
      }
    ]} />
    <Text x={104} y={504} w={272} color="#FFF6E4" size={29} font="Jersey 20" lineHeight={33}>Walk interrupted</Text>
    <Text x={104} y={540} w={266} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>Wayborn closed during your walk.</Text>
    <Frame name="Recorded" x={20} y={574} flex="row" w={350} h={36} gap={10} justify="center" items="center" bg="#4E2E1C" rounded={8}>
      <Text color="#FFF6E4" size={17} font="Signika" weight="bold" lineHeight={22}>2.1 km recorded  ·  24 min active</Text>
    </Frame>
    <Frame name="Finish and save" x={20} y={622} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:check" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Finish and save</Text>
    </Frame>
    <Frame name="Discard adventure…" x={20} y={678} flex="row" w={350} h={44} justify="center" items="center">
      <Text color="#FFB0A0" size={16} font="Signika" weight="bold" lineHeight={21}>Discard adventure…</Text>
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
  <Frame name="14 · Location is off" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f0e3445b7c4707a26ee2945e319720d35bd307bf"
      }
    ]} />
    <Frame name="Leather pack" y={536} w={390} h={308}>
      <Rectangle name="Leather" y={24} w={390} h={284} bg="#3A2219" />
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
    <Rectangle name="Location is off" x={28} y={584} w={52} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9d256a4cfd78310b21fe006d0a8137629de9e4e7"
      }
    ]} />
    <Text x={104} y={574} w={272} color="#FFF6E4" size={27} font="Jersey 20" lineHeight={31}>Location is off</Text>
    <Text x={104} y={608} w={266} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>You can browse the map. Allow precise location to start an adventure.</Text>
    <Frame name="Open Settings" x={20} y={668} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Open Settings</Text>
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
  <Frame name="15 · Map unavailable" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "968e218aa9b004f735ccf596de358d43a4de1839"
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
    <Frame name="Leather pack" y={536} w={390} h={308}>
      <Rectangle name="Leather" y={24} w={390} h={284} bg="#3A2219" />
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
    <Rectangle name="Map unavailable" x={24} y={584} w={60} h={48} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "a074e0e337649ea17d1eeafe71fcc50646a82f98"
      }
    ]} />
    <Text x={104} y={574} w={272} color="#FFF6E4" size={27} font="Jersey 20" lineHeight={31}>Map unavailable</Text>
    <Text x={104} y={608} w={266} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>Your walk is still recording. Map tiles need a connection.</Text>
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
  <Frame name="16 · Loop too large" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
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
    <Frame name="Leather pack" y={536} w={390} h={308}>
      <Rectangle name="Leather" y={24} w={390} h={284} bg="#3A2219" />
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
    <Rectangle name="Loop too large" x={24} y={584} w={60} h={56} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "1807dcb88865a5b51dd95646c477376c1fa85530"
      }
    ]} />
    <Text x={104} y={574} w={272} color="#FFF6E4" size={27} font="Jersey 20" lineHeight={31}>Loop too large</Text>
    <Text x={104} y={608} w={266} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>Try smaller loops under 4 km². Stay on safe paths.</Text>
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
  <Frame name="17 · Choose a name" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f0e3445b7c4707a26ee2945e319720d35bd307bf"
      }
    ]} />
    <Frame name="Goals note" x={18} y={118} w={120} h={54}>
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
    <Frame name="Level sign" x={14} y={62} w={128} h={60}>
      <Rectangle name="Board" w={128} h={60} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "363cd268e876e365b2259bbb77ccd7620638a2d0"
        }
      ]} />
      <Rectangle name="You" x={10} y={18} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "bbc80e86d5df1d8b7c3f7722ba37ffc01759fed9"
        }
      ]} />
      <Text x={54} y={15} w={66} color="#33191F" size={21} font="Jersey 20" lineHeight={24}>Lv. 19</Text>
      <Rectangle name="Track" x={54} y={41} w={60} h={6} bg="#33191F38" rounded={2} />
      <Rectangle name="Progress" x={54} y={41} w={38} h={6} bg="#2F7F52" rounded={2} />
    </Frame>
    <Frame name="Reset tag" x={236} y={62} w={140} h={54}>
      <Rectangle name="Tag" w={140} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f3d6ada5b5bc49f9e2a1682bc311507bd60d3906"
        }
      ]} />
      <Rectangle name="Hourglass" x={15} y={21} w={20} h={26} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "340bd2a65a9c3faa5ca82f5c7676057d7a19198b"
        }
      ]} />
      <Text x={40} y={24} w={96} color="#33191F" font="Signika" weight={600} lineHeight={18}>Reset in 2d 6h</Text>
    </Frame>
    <Frame name="Map style" x={328} y={428} w={48} h={48}>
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
    <Frame name="Center on you" x={328} y={480} w={48} h={48}>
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
    <Frame name="Leather pack" y={536} w={390} h={308}>
      <Rectangle name="Leather" y={24} w={390} h={284} bg="#3A2219" />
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
    <Rectangle name="You" x={26} y={584} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "bbc80e86d5df1d8b7c3f7722ba37ffc01759fed9"
      }
    ]} />
    <Text x={104} y={574} w={272} color="#FFF6E4" size={27} font="Jersey 20" lineHeight={31}>Choose a name to capture</Text>
    <Text x={104} y={608} w={266} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>You can start exploring now. Choose a public name to claim territory.</Text>
    <Frame name="Choose a name" x={20} y={668} flex="row" w={168} h={52} gap={10} justify="center" items="center" bg="#6E4227" rounded={14}>
      <Text color="#FFF6E4" size={18} font="Signika" weight="bold" lineHeight={23}>Choose a name</Text>
    </Frame>
    <Frame name="Play" x={198} y={668} flex="row" w={172} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:play" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Play</Text>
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
  <Frame name="18 · Couldn’t save" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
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
    <Frame name="Leather pack" y={536} w={390} h={308}>
      <Rectangle name="Leather" y={24} w={390} h={284} bg="#3A2219" />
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
    <Rectangle name="Couldn’t save your walk" x={28} y={584} w={52} h={48} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "45d938aca1c5b26c3892972d96143ce042115909"
      }
    ]} />
    <Text x={104} y={574} w={272} color="#FFF6E4" size={27} font="Jersey 20" lineHeight={31}>Couldn’t save your walk</Text>
    <Text x={104} y={608} w={266} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>Your recorded data is kept. Retry saving before leaving this session.</Text>
    <Frame name="Try again" x={20} y={668} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:refresh-cw" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Try again</Text>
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
</Frame>