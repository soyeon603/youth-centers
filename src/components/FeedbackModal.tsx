import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { sendFeedback, type FeedbackResult } from '../lib/feedback';

const ERRORS: Record<Exclude<FeedbackResult, 'ok'>, string> = {
  too_soon: '방금 보내셨어요. 잠시 후에 다시 보내 주세요.',
  unavailable: '지금은 보낼 수 없어요. 나중에 다시 시도해 주세요.',
  error: '보내지 못했어요. 잠시 후 다시 시도해 주세요.',
};

/** 앱 문의·수정 요청 입력창. centerId/centerName이 있으면 그 센터에 대한 수정 요청으로 보냅니다. */
export function FeedbackModal({
  visible, onClose, centerId, centerName,
}: { visible: boolean; onClose: () => void; centerId?: string; centerName?: string }) {
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    onClose();
    // 닫을 때 상태 초기화 (보낸 직후에 닫으면 빈 입력창으로)
    setTimeout(() => {
      setDone(false);
      setError('');
      if (done) { setMessage(''); setContact(''); }
    }, 200);
  };

  const submit = async () => {
    if (!message.trim() || sending) return;
    setSending(true);
    setError('');
    const r = await sendFeedback({ message, contact, centerId });
    setSending(false);
    if (r === 'ok') setDone(true);
    else setError(ERRORS[r]);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="닫기" />
        <View style={s.card} accessibilityViewIsModal>
          {done ? (
            <>
              <Text style={s.title}>보내 주셔서 고마워요</Text>
              <Text style={s.desc}>남겨 주신 내용은 확인 후 반영할게요.</Text>
              <Pressable style={s.send} onPress={close} accessibilityRole="button"><Text style={s.sendText}>닫기</Text></Pressable>
            </>
          ) : (
            <>
              <Text style={s.title}>{centerName ? '정보 수정 요청' : '문의 · 수정 요청'}</Text>
              {centerName ? <Text style={s.target} numberOfLines={1}>대상: {centerName}</Text> : null}
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder={centerName ? '틀린 정보나 바뀐 내용을 알려 주세요' : '문의나 고쳤으면 하는 점을 적어 주세요'}
                multiline
                maxLength={1000}
                style={[s.input, s.message]}
                accessibilityLabel="문의 내용"
                autoFocus={Platform.OS === 'web'}
              />
              <TextInput
                value={contact}
                onChangeText={setContact}
                placeholder="답장받을 연락처 (선택)"
                maxLength={200}
                autoCapitalize="none"
                style={s.input}
                accessibilityLabel="연락처 (선택)"
              />
              <Text style={s.note}>주민번호·계좌 같은 개인정보는 적지 마세요. 연락처는 답장이 필요할 때만 적어 주세요.</Text>
              {error ? <Text style={s.error}>{error}</Text> : null}
              <View style={s.row}>
                <Pressable style={s.cancel} onPress={close} accessibilityRole="button"><Text style={s.cancelText}>취소</Text></Pressable>
                <Pressable
                  style={[s.send, (!message.trim() || sending) && s.sendOff]}
                  onPress={submit}
                  disabled={!message.trim() || sending}
                  accessibilityRole="button"
                >
                  <Text style={s.sendText}>{sending ? '보내는 중…' : '보내기'}</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 16, padding: 18, gap: 10 },
  title: { fontSize: 17, fontWeight: '800' },
  desc: { fontSize: 14, color: '#555' },
  target: { fontSize: 13, color: '#2f80ed' },
  input: { borderWidth: 1, borderColor: '#d5d9df', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  message: { minHeight: 96, textAlignVertical: 'top' },
  note: { fontSize: 11, color: '#999', lineHeight: 15 },
  error: { fontSize: 13, color: '#d63b3b' },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  cancel: { flex: 1, borderWidth: 1, borderColor: '#d5d9df', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  cancelText: { fontSize: 14, color: '#333', fontWeight: '600' },
  send: { flex: 1, backgroundColor: '#2f80ed', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  sendOff: { backgroundColor: '#a9c8f5' },
  sendText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
