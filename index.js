const { Client, GatewayIntentBits, EmbedBuilder, Collection, Events } = require('discord.js');
const http = require('http');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildInvites
    ]
});

const invites = new Collection();

const WELCOME_CHANNEL_ID = '1576878090989346826';
const LEAVE_CHANNEL_ID = '1576993777644605511';

// خادم HTTP لإبقاء خدمة Render مستجيبة لـ UptimeRobot
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('SAKOTR SHOP Bot is running!');
}).listen(PORT, () => {
    console.log(`🌐 HTTP server listening on port ${PORT}`);
});

client.once(Events.ClientReady, async (readyClient) => {
    console.log(`✅ Logged in as ${readyClient.user.tag}`);

    for (const [guildId, guild] of readyClient.guilds.cache) {
        try {
            const firstInvites = await guild.invites.fetch();
            invites.set(guildId, new Collection(firstInvites.map((inv) => [inv.code, inv.uses])));
        } catch (err) {
            console.log(`تعذر جلب الدعوات لسيرفر ${guild.name}: ${err.message}`);
        }
    }
});

client.on(Events.InviteCreate, (invite) => {
    const guildInvites = invites.get(invite.guild.id);
    if (guildInvites) guildInvites.set(invite.code, invite.uses);
});

client.on(Events.InviteDelete, (invite) => {
    const guildInvites = invites.get(invite.guild.id);
    if (guildInvites) guildInvites.delete(invite.code);
});

// ==========================================
// 1. كود الترحيب عند دخول عضو جديد (Welcome)
// ==========================================
client.on(Events.GuildMemberAdd, async (member) => {
    const channel = member.guild.channels.cache.get(WELCOME_CHANNEL_ID);
    if (!channel) return;

    let inviterText = 'غير معروف';
    try {
        const cachedInvites = invites.get(member.guild.id);
        const newInvites = await member.guild.invites.fetch();
        const usedInvite = newInvites.find(
            (inv) => cachedInvites && inv.uses > (cachedInvites.get(inv.code) || 0)
        );

        invites.set(member.guild.id, new Collection(newInvites.map((inv) => [inv.code, inv.uses])));

        if (usedInvite && usedInvite.inviter) {
            inviterText = `<@${usedInvite.inviter.id}>`;
        }
    } catch (error) {
        console.error('خطأ في جلب الداعي:', error.message);
    }

    const createdTimestamp = Math.floor(member.user.createdTimestamp / 1000);

    const welcomeEmbed = new EmbedBuilder()
        .setColor('#2B2D31')
        .setAuthor({
            name: member.user.username,
            iconURL: member.user.displayAvatarURL({ dynamic: true })
        })
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 512 }))
        .setDescription(
            `**🔗 WELCOME TO SAKOTR SHOP 🔗**\n\n` +
            `👋 Welcome <@${member.id}>!\n\n` +
            `🔥 Bienvenue dans notre communauté !\n\n` +
            `❤️ مرحبًا بك في عائلة **SAKOTR SHOP!**\n` +
            `🏆 نتمنى لك إقامة ممتعة معنا!\n\n` +
            `👤 **MEMBER**\n` +
            `<@${member.id}>\n\n` +
            `📅 **ACCOUNT CREATED**\n` +
            `<t:${createdTimestamp}:R>\n\n` +
            `✨ **MEMBER COUNT**\n` +
            `${member.guild.memberCount}\n\n` +
            `🌹 **INVITED BY**\n` +
            `${inviterText}`
        )
        .setTimestamp();

    try {
        await channel.send({
            content: `<@${member.id}>`,
            embeds: [welcomeEmbed]
        });
    } catch (error) {
        console.error('خطأ في إرسال رسالة الترحيب:', error.message);
    }
});

// ==========================================
// 2. كود المغادرة عند خروج عضو (Goodbye)
// ==========================================
client.on(Events.GuildMemberRemove, async (member) => {
    const channel = member.guild.channels.cache.get(LEAVE_CHANNEL_ID);
    if (!channel) return;

    const leaveEmbed = new EmbedBuilder()
        .setColor('#ED4245')
        .setAuthor({
            name: member.user.username,
            iconURL: member.user.displayAvatarURL({ dynamic: true })
        })
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 512 }))
        .setTitle('👋 Goodbye from SAKOTR SHOP!')
        .setDescription(
            `غادر العضو <@${member.id}> السيرفر.\n` +
            `نتمنى له التوفيق!\n` +
            `📊 عدد الأعضاء الحالي: **${member.guild.memberCount}**`
        )
        .setTimestamp();

    try {
        await channel.send({
            content: `<@${member.id}>`,
            embeds: [leaveEmbed]
        });
    } catch (error) {
        console.error('خطأ في إرسال رسالة المغادرة:', error.message);
    }
});

// تسجيل الدخول باستخدام متغير البيئة BOT_TOKEN
const token = process.env.BOT_TOKEN;

if (!token) {
    console.error('❌ لم يتم العثور على المتغير BOT_TOKEN في متغيرات البيئة (Environment Variables)!');
    process.exit(1);
}

client.login(token.trim()).catch((err) => {
    console.error('❌ فشل تسجيل الدخول إلى ديسكورد:', err.message);
    process.exit(1);
});
