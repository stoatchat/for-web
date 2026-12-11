import { createFormControl, createFormGroup } from "solid-forms";
import { BiSolidPalette, BiSolidSpeaker } from "solid-icons/bi";
import { createSignal, For, Show } from "solid-js";

import { PublicBot, PublicChannelInvite } from "@stoat/lib";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { useModals } from "@revolt/modal";
import {
  Button,
  CategoryButton,
  Column,
  ComboBox,
  DataTable,
  Form2,
  IconButton,
  List,
  Notice,
  Row,
  Slider2,
  Symbol,
  Text,
  TextField,
  typography,
  UserCard2,
} from "@revolt/ui";
import { SideSheet } from "@revolt/ui/components/floating/SideSheet";

const NewComponent = styled("div", {
  base: {
    background: "blue",
    color: "white",
  },
});

const newComponent = cva({
  base: {
    background: "blue",
    color: "white",
  },
});

function FormTest() {
  const group = createFormGroup({
    name: createFormControl(""),
    email: createFormControl("", {
      // required: true,
      validators: (value: string) =>
        value.length <= 15 ? { isMissing: true } : null,
    }),
  });

  const onSubmit = async () => {
    console.info(group.data);
  };

  const submit = Form2.useSubmitHandler(group, onSubmit);

  return (
    <form onSubmit={submit}>
      <label for="name">Your name</label>
      <Form2.TextField
        minlength={1}
        maxlength={32}
        counter
        name="name"
        control={group.controls.name}
      />

      <label for="email">Your email address</label>
      <Form2.TextField
        name="email"
        type="email"
        control={group.controls.email}
      />

      <button>Submit</button>
    </form>
  );
}

export function DevelopmentPage() {
  const client = useClient();
  const { openModal } = useModals();

  function open() {
    openModal({
      type: "channel_toggle_mature",
      channel: client().channels.find((x) => x.name === "Empty Test Channel")!,
      // type: "custom_status",
      // client: clientController.getCurrentClient()!,
    });
  }

  const manyData = new Array(1000).fill(0).map((_, idx) => idx);
  const [showModalSideSheet, setShowModalSideSheet] = createSignal(false);
  const [showSideSheet, setShowSideSheet] = createSignal(false);
  const [showNUCSheet, setShowNUCSheet] = createSignal(false);

  return (
    <div class={css({ display: "flex", width: "100%", height: "100%" })}>
      <Row width="100%">
        <div
          use:scrollable={{ direction: "y" }}
          style={{ width: "100%", height: "100%" }}
        >
          <Column width="100%">
            <Button
              onPress={() => {
                client()
                  .api.get("/invites/Testers")
                  .then((invite) => PublicChannelInvite.from(client(), invite))
                  .then((invite) => openModal({ type: "invite", invite }));
              }}
            >
              invite test
            </Button>
            <Button
              onPress={() => {
                client()
                  .api.get("/bots/01FHGJ3NPP7XANQQH8C2BE44ZY/invite")
                  .then((bot) => new PublicBot(client(), bot))
                  .then((bot) => openModal({ type: "add_bot", invite: bot }));
              }}
            >
              bot test
            </Button>
            <Button
              onPress={() => {
                setShowModalSideSheet((prev) => !prev);
              }}
            >
              toggle modal side sheet :)
            </Button>
            <Button
              onPress={() => {
                setShowSideSheet((prev) => !prev);
              }}
            >
              toggle standard side sheet :))
            </Button>
            <Button
              onPress={() => {
                setShowNUCSheet((prev) => !prev);
              }}
            >
              toggle new user card ✨
            </Button>

            <Show when={showModalSideSheet()}>
              <SideSheet
                variant="modal"
                type="detached"
                title={
                  <Text class="title" size="large">
                    SideSheet
                  </Text>
                }
                show={showModalSideSheet()}
                withCloseButton
                onClose={() => {
                  setShowModalSideSheet(false);
                }}
              >
                <p class={typography({ class: "body" })}>
                  Side sheets show secondary content anchored to the side of the
                  screen
                </p>
                <p class={typography({ class: "body" })}>
                  Try switching to a RTL language! The sidesheet will update
                  it's position accordingly 🐇
                </p>
              </SideSheet>
            </Show>
            <Show when={showNUCSheet()}>
              <SideSheet
                variant="modal"
                type="detached"
                show={showNUCSheet()}
                onClose={() => {
                  setShowNUCSheet(false);
                }}
              >
                <UserCard2
                  user={client().users.get("01FDVES092RQR3YTY4JBGA0VCA")!}
                />
              </SideSheet>
            </Show>

            <Row align>
              <Button variant="elevated">Elevated</Button>
              <Button variant="filled">Filled</Button>
              <Button variant="tonal">Tonal</Button>
              <Button variant="outlined">Outlined</Button>
              <Button variant="text">Text</Button>
            </Row>

            <Row>
              <Slider2 value={50} orientation="vertical" />
              <Slider2
                value={50}
                orientation="vertical"
                verticalDirection="top-to-bottom"
              />
            </Row>
            <Row align>
              <IconButton variant="filled">
                <Symbol fill>face</Symbol>
              </IconButton>
              <IconButton variant="tonal">
                <Symbol fill>face</Symbol>
              </IconButton>
              <IconButton variant="outlined">
                <Symbol fill>face</Symbol>
              </IconButton>
              <IconButton variant="standard">
                <Symbol fill>face</Symbol>
              </IconButton>
            </Row>
            <Row align>
              <IconButton size="xs" shape="square">
                <Symbol fill>face</Symbol>
              </IconButton>
              <IconButton size="sm" shape="square">
                <Symbol fill>face</Symbol>
              </IconButton>
              <IconButton size="md" shape="square">
                <Symbol fill>face</Symbol>
              </IconButton>
              <IconButton size="lg" shape="square">
                <Symbol fill>face</Symbol>
              </IconButton>
              <IconButton size="xl" shape="square">
                <Symbol fill>face</Symbol>
              </IconButton>
            </Row>

            <DataTable
              header={<Text class="title">Table Title</Text>}
              columns={["idx", "hello", "2"]}
              itemCount={manyData.length}
            >
              {(page, itemsPerPage) => (
                <For
                  each={manyData.slice(
                    page * itemsPerPage,
                    page * itemsPerPage + itemsPerPage,
                  )}
                >
                  {(item) => (
                    <DataTable.Row>
                      <DataTable.Cell>{item}</DataTable.Cell>
                      <DataTable.Cell>rahh</DataTable.Cell>
                      <DataTable.Cell>123</DataTable.Cell>
                    </DataTable.Row>
                  )}
                </For>
              )}
            </DataTable>

            <FormTest />

            <div
              style={{
                width: "480px",
                height: "480px",
                display: "grid",
                "place-items": "center",
                color: "red",
              }}
            >
              <Symbol size={128} fill>
                face
              </Symbol>
            </div>

            <TextField
              variant="outlined"
              label="Outlined Input"
              placeholder="Type here :D"
            />

            <TextField
              variant="filled"
              label="Filled Input"
              placeholder="Type here :D"
            />

            <div
              // have to wrap the component in something that can receive a directive
              use:floating={{
                tooltip: { content: "hello", placement: "bottom" },
              }}
            >
              <NewComponent>hello, but im from panda-css</NewComponent>
            </div>

            <div
              class={newComponent()}
              use:floating={{
                tooltip: { content: "hello", placement: "bottom" },
              }}
            >
              best of both worlds?
            </div>

            <Button onPress={open}>Open Modal</Button>
            <Button
              use:floating={{ tooltip: { content: "hi", placement: "bottom" } }}
            >
              I'm a button with a tooltip!
            </Button>
            <div style={{ padding: "1em", width: "400px" }}>
              <Column>
                <CategoryButton
                  icon={<BiSolidPalette size={24} />}
                  description="description!"
                  onClick={() => void 0}
                >
                  I am a button
                </CategoryButton>
                <CategoryButton.Collapse
                  icon={<BiSolidSpeaker size={24} />}
                  description="description!"
                  title="Choose output device tbh"
                >
                  <CategoryButton
                    description="Active device"
                    onClick={() => void 0}
                    icon={<div style={{ width: "24px" }} />}
                  >
                    Realtek Audio
                  </CategoryButton>
                  <CategoryButton
                    onClick={() => void 0}
                    icon={<div style={{ width: "24px" }} />}
                  >
                    Line-Out Speaker
                  </CategoryButton>
                  <CategoryButton
                    onClick={() => void 0}
                    icon={<div style={{ width: "24px" }} />}
                  >
                    Airpods 3
                  </CategoryButton>
                  <CategoryButton
                    icon={<div style={{ width: "24px" }} />}
                    action={
                      <ComboBox>
                        <option>deez</option>
                      </ComboBox>
                    }
                  >
                    combo box
                  </CategoryButton>
                </CategoryButton.Collapse>
              </Column>
            </div>
            <Notice>
              ATTENTION ONE ENTIRE GIANT MAN IS ENTERING YOUR WALLS AS WE SPEEK
            </Notice>
            <Notice icon="error">
              he is RAPIDLY APPROACHING YOUR LOCATION
            </Notice>
            <Notice icon="two_pager">
              This is a very long notice. You can observe it being very long as
              you read this. Please note that this notice is so long that it
              carries over into a second (or perhaps even a third!) line. This
              notice is so long, in fact, that you quite possibly have become
              overwhelmed with boredom by time you have gotten to this point!
            </Notice>
            <Notice icon="link">
              https://github.com/stoatchat/for-android/blob/e469727fa79029af4bd728869b39d9b4dd33bd97/shared/src/commonMain/kotlin/chat/stoat/composables/generic/InfoNotice.kt
            </Notice>
          </Column>
        </div>
        <Show when={showSideSheet()}>
          <SideSheet
            variant="standard"
            title={
              <Text class="title" size="large">
                Standard SideSheet
              </Text>
            }
          >
            <p class={typography({ class: "body" })}>
              Side sheets show secondary content anchored to the side of the
              screen
            </p>
            <List>
              <For each={new Array(100)}>
                {(i) => <List.Item>Item {i}</List.Item>}
              </For>
            </List>
          </SideSheet>
        </Show>
      </Row>
    </div>
  );
}
