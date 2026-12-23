<Frame name="Step 3" x={1082} y={3541} w={392} h={390}>
  <Frame name="Board" w={392} h={270} bg="#74472E" rounded={18} overflow="hidden">
    <Rectangle name="Wood" y={-200} w={392} h={850} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7e5cf57e8a28490d85a15f46f775c8077c5bb33d"
      }
    ]} />
    <Frame name="Finished note" x={26} y={76} w={342} h={126} rotate={-2}>
      <Rectangle name="Paper" w={342} h={126} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "88f81e5dee1b84f7e42969e4b326564aef037105"
        }
      ]} />
      <Text x={18} y={20} color="#1F6B45" size={13} weight={800} lineHeight={17}>Finished</Text>
      <Text x={18} y={38} color="#33191F" size={18} weight={800} lineHeight={23}>Explore 20 places</Text>
      <Text x={18} y={65} color="#694743" weight="bold" lineHeight={18}>60 XP  ·  18 coins</Text>
      <Text x={18} y={88} color="#694743" size={13} weight={600} lineHeight={17}>Collecting</Text>
      <Frame name="Collect" x={222} y={40} flex="row" w={106} h={50} gap={8} justify="center" items="center" bg="#E3C98A" stroke="#33191F" strokeWidth={2} rounded={12}>
        <Icon name="lucide:loader-circle" size={22} color="#141821" />
      </Frame>
    </Frame>
    <Rectangle name="Pin" x={184} y={58} w={24} h={24} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "535ea50f9c9fcce3655132066f4eba7f04c1b61e"
      }
    ]} />
  </Frame>
  <Text y={288} color="#F9FAFF" size={18} weight={800} lineHeight={23}>3  Collect</Text>
  <Text y={318} color="#E2CFC4" size={15} weight={600} lineHeight={20}>The button waits for the server.</Text>
  <Text y={340} color="#E2CFC4" size={15} weight={600} lineHeight={20}>Nothing is paid or celebrated yet.</Text>
</Frame>