/**
 * 문의 양식 (성인 · 엘리트/프로 · ELITE PREP 공용)
 * 접수받을 서버가 아직 없어서, 입력한 내용을 정리해 복사해 주고
 * 카카오톡 채널에서 직접 보내도록 안내합니다. 홈페이지에는 저장하거나 전송하지 않습니다.
 */
function buildInquiryText(form) {
  const title = form.parentElement.querySelector('.form-title');
  const lines = ['[홈페이지] ' + (title ? title.textContent.trim() : '문의')];
  form.querySelectorAll('input[name], select[name]').forEach(el => {
    const value = el.tagName === 'SELECT'
      ? (el.value ? el.options[el.selectedIndex].text : '')
      : el.value.trim();
    if (!value) return;
    const label = form.querySelector('label[for="' + el.id + '"]');
    const name = label ? label.textContent.replace('*', '').replace('(선택)', '').trim() : el.name;
    lines.push(name + ': ' + value);
  });
  return lines.join('\n');
}

async function copyInquiry(successId) {
  const panel = document.getElementById(successId);
  const box = panel.querySelector('.inquiry-text');
  const status = panel.querySelector('.inquiry-status');
  let copied = false;
  try {
    await navigator.clipboard.writeText(box.value);
    copied = true;
  } catch (e) {
    box.focus();
    box.select();
    try { copied = document.execCommand('copy'); } catch (e2) { copied = false; }
  }
  status.textContent = copied
    ? '문의 내용을 복사했습니다. 채팅창에 붙여넣고 보내 주세요.'
    : '아래 내용을 길게 눌러 복사한 뒤, 채팅창에 붙여넣고 보내 주세요.';
}

function handleFormSubmit(formId, btnId, contentId, successId) {
  const form = document.getElementById(formId);
  const agreeBox = form.querySelector('.agree-box');
  const name = form.querySelector('[name="name"]');
  const phone = form.querySelector('[name="phone"]');

  if (agreeBox && !agreeBox.classList.contains('checked')) { alert('개인정보 수집에 동의해주세요.'); return; }
  if (!name.value.trim()) { alert('이름을 입력해주세요.'); return; }
  if (phone.value.replace(/\D/g, '').length < 10) { alert('연락처를 정확히 입력해주세요.'); return; }

  const panel = document.getElementById(successId);
  panel.querySelector('.inquiry-text').value = buildInquiryText(form);
  document.getElementById(contentId).style.display = 'none';
  panel.classList.add('visible');
  panel.scrollIntoView({ block: 'center' });
  copyInquiry(successId);
}
