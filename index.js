const { Client, GatewayIntentBits, EmbedBuilder, Collection } = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildInvites
    ]
});

// تخزين الدعوات في الذاكرة لمعرفة الداعي بدقة
const invites = new Collection();

// معرفات القنوات (Channels IDs)
const WELCOME_CHANNEL_ID = '1576878090989346826';
const LEAVE_CHANNEL_ID = '1576993777644605511';

client.once('ready', async () => {
    console.log(`✅ Logged in as ${client.user.tag}`);

    // جلب جميع الدعوات الحالية عند تشغيل البوت
    for (const [guildId, guild] of client.guilds.cache) {
        try {
            const firstInvites = await guild.invites.fetch();
            invites.set(guildId, new Collection(firstInvites.map((inv) => [inv.code, inv.uses])));
        } catch (err) {
            console.log(`تعذر جلب الدعوات لسيرفر ${guild.name} (تأكد من صلاحية Manage Server)`);
        }
    }
});

// تحديث الدعوات عند إنشاء دعوة جديدة
client.on('inviteCreate', (invite) => {
    const guildInvites = invites.get(invite.guild.id);
    if (guildInvites) guildInvites.set(invite.code, invite.uses);
});

// تحديث الدعوات عند حذف دعوة
client.on('inviteDelete', (invite) => {
    const guildInvites = invites.get(invite.guild.id);
    if (guildInvites) guildInvites.delete(invite.code);
});

// ==========================================
// 1. كود الترحيب عند دخول عضو جديد (Welcome)
// ==========================================
client.on('guildMemberAdd', async (member) => {
    const channel = member.guild.channels.cache.get(WELCOME_CHANNEL_ID);
    if (!channel) return;

    // البحث عن الشخص الذي قام بالدعوة
    let inviterText = 'غير معروف';
    try {
        const cachedInvites = invites.get(member.guild.id);
        const newInvites = await member.guild.invites.fetch();
        const usedInvite = newInvites.find(inv => cachedInvites && inv.uses > (cachedInvites.get(inv.code) || 0));
        
        // تحديث الكاش
        invites.set(member.guild.id, new Collection(newInvites.map((inv) => [inv.code, inv.uses])));

        if (usedInvite && usedInvite.inviter) {
            inviterText = `<@${usedInvite.inviter.id}>`;
        }
    } catch (error) {
        console.error('خطأ في جلب الداعي:', error);
    }

    // حساب وقت إنشاء الحساب بصيغة ديسكورد التفاعلية (مثل: il y a 3 mois / منذ 3 أشهر)
    const createdTimestamp = Math.floor(member.user.createdTimestamp / 1000);

    const welcomeEmbed = new EmbedBuilder()
        .setColor('#2B2D31') // لون داكن متناسق مثل الصورة الأولى
        .setAuthor({ 
            name: member.user.username, 
            iconURL: member.user.displayAvatarURL({ dynamic: true }) 
        })
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 512 })) // صورة العضو فوق على اليمين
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
        .setTimestamp(); // يضع التاريخ والوقت في الأسفل تلقائياً

    // إرسال التاغ فوق الـ Embed مع الإطار
    await channel.send({
        content: `<@${member.id}>`,
        embeds: [welcomeEmbed]
    });
});

// ==========================================
// 2. كود المغادرة عند خروج عضو (Goodbye)
// ==========================================
client.on('guildMemberRemove', async (member) => {
    const channel = member.guild.channels.cache.get(LEAVE_CHANNEL_ID);
    if (!channel) return;

    const leaveEmbed = new EmbedBuilder()
        .setColor('#ED4245') // الشريط الأحمر على الجانب مثل الصورة الثانية
        .setAuthor({ 
            name: member.user.username, 
            iconURL: member.user.displayAvatarURL({ dynamic: true }) 
        })
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 512 })) // صورة العضو
        .setTitle('👋 Goodbye from SAKOTR SHOP!')
        .setDescription(
            `غادر العضو <@${member.id}> السيرفر.\n` +
            `نتمنى له التوفيق!\n` +
            `📊 عدد الأعضاء الحالي: **${member.guild.memberCount}**`
        )
        .setTimestamp();

    // إرسال التاغ فوق الـ Embed مع الإطار
    await channel.send({
        content: `<@${member.id}>`,
        embeds: [leaveEmbed]
    });
});

// ضع توكن البوت الخاص بك هنا
client.login('YOUR_BOT_TOKEN_HERE');
