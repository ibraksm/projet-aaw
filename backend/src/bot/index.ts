import { Client, Events, GatewayIntentBits, MessageFlags, SlashCommandBuilder } from "discord.js";
import type { ChatInputCommandInteraction } from "discord.js";
import { Category, Condition } from "../models/index.ts";
import { db } from "../services/database.ts";
import { env } from "../services/discord.ts";
import { ListingError } from "../services/listings.ts";
import { markSold, publish, sellableListings } from "./actions.ts";

const prefix = env("BOT_PREFIX");
const choices = (values: Record<string, string>) => Object.values(values).map((v) => ({ name: v, value: v }));

interface Command {
  data: Pick<SlashCommandBuilder, "name" | "toJSON">;
  execute(interaction: ChatInputCommandInteraction): Promise<string>;
}

const commands: Command[] = [
  {
    data: new SlashCommandBuilder()
      .setName(`${prefix}-publier`)
      .setDescription("Publier une annonce")
      .addStringOption((o) => o.setName("objet").setDescription("Ce que vous vendez").setRequired(true).setMaxLength(100))
      .addStringOption((o) => o.setName("categorie").setDescription("Catégorie").setRequired(true).addChoices(...choices(Category)))
      .addNumberOption((o) => o.setName("prix").setDescription("Prix en euros").setRequired(true).setMinValue(0))
      .addStringOption((o) => o.setName("etat").setDescription("État").setRequired(true).addChoices(...choices(Condition)))
      .addStringOption((o) => o.setName("description").setDescription("Détails").setMaxLength(1000)),
    execute: ({ user, options }) =>
      publish(db, user.id, {
        title: options.getString("objet", true),
        category: options.getString("categorie", true),
        price: options.getNumber("prix", true),
        condition: options.getString("etat", true),
        description: options.getString("description") ?? "",
      }),
  },
  {
    data: new SlashCommandBuilder()
      .setName(`${prefix}-vendu`)
      .setDescription("Marquer une de vos annonces comme vendue")
      .addStringOption((o) => o.setName("annonce").setDescription("L'annonce vendue").setRequired(true).setAutocomplete(true)),
    execute: ({ user, options }) => markSold(db, user.id, options.getString("annonce", true)),
  },
];

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, async (ready) => {
  await ready.application.commands.set(commands.map((c) => c.data.toJSON()), env("DISCORD_GUILD_ID"));
  console.log(`Bot connecté : ${ready.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isAutocomplete()) {
    try {
      await interaction.respond(await sellableListings(db, interaction.user.id, interaction.options.getFocused()));
    } catch {
      await interaction.respond([]).catch(console.error);
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;
  const command = commands.find((c) => c.data.name === interaction.commandName);
  if (!command) return;

  try {
    // Le tableur peut dépasser les 3 secondes accordées par Discord pour répondre
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply(await command.execute(interaction));
  } catch (error) {
    if (!(error instanceof ListingError)) console.error(error);
    const message = error instanceof ListingError ? error.message : "Une erreur est survenue.";
    await interaction.editReply(message).catch(console.error);
  }
});

await client.login(env("DISCORD_BOT_TOKEN"));
