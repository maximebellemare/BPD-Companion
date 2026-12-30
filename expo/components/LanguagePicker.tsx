import React, { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ChevronDown, Globe2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/hooks/useLanguage';
import { useAppTheme } from '@/providers/ThemeProvider';
import { SELECTABLE_LANGUAGES } from '@/lib/i18n/languageStorage';
import { LOCALIZATION_QA } from '@/lib/i18n/releaseLanguages';
import { getLanguageLabel } from '@/lib/i18n/languages';

export default function LanguagePicker() {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation('common');
  const { language, setLanguage } = useLanguage();
  const { colors } = useAppTheme();
  if (SELECTABLE_LANGUAGES.length < 2) return null;
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={t('language')}
      onPress={() => setOpen(true)} style={[styles.trigger, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Globe2 size={18} color={colors.textSecondary}/>
      <Text style={[styles.label,{color:colors.text}]}>{getLanguageLabel(language)}</Text>
      <ChevronDown size={17} color={colors.textSecondary}/>
    </Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={()=>setOpen(false)} presentationStyle="pageSheet">
      <SafeAreaView style={[styles.sheet,{backgroundColor:colors.background}]}>
        <View style={styles.header}>
          <Text style={[styles.title,{color:colors.text}]}>{t('language')}</Text>
          <Pressable accessibilityRole="button" onPress={()=>setOpen(false)} hitSlop={12}>
            <Text style={[styles.label,{color:colors.textSecondary}]}>{t('cancel')}</Text>
          </Pressable>
        </View>
        {LOCALIZATION_QA && <Text style={[styles.qa, { color: colors.textSecondary }]}>Internal localization QA · translations and safety checks are not approved for public use.</Text>}
        <FlatList data={SELECTABLE_LANGUAGES} keyExtractor={item=>item}
          renderItem={({item})=><Pressable accessibilityRole="button" accessibilityState={{selected:language===item}}
            testID={'language-'+item} style={[styles.option,{borderColor:colors.border}]}
            onPress={async()=>{await setLanguage(item);setOpen(false);}}>
            <Text style={[styles.label,{color:colors.text}]}>{getLanguageLabel(item)}</Text>
            {language===item && <Check size={20} color={colors.text}/>}
          </Pressable>}/>
      </SafeAreaView>
    </Modal>
  </>;
}
const styles=StyleSheet.create({
  trigger:{minHeight:44,borderWidth:1,borderRadius:12,flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:9,paddingHorizontal:14,paddingVertical:8,marginBottom:12},
  label:{fontSize:15,fontWeight:'600',flexShrink:1},
  sheet:{flex:1,paddingHorizontal:20},
  header:{paddingVertical:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:16},
  title:{fontSize:24,fontWeight:'700'},
  qa:{fontSize:13,lineHeight:19,marginBottom:10},
  option:{minHeight:56,borderBottomWidth:StyleSheet.hairlineWidth,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:10,gap:12},
});
