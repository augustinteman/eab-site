const subjects = new Set(['Informations sur le fauteuil','Demande de devis','Démonstration','Partenariat','Autre question']);
module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST') return res.status(405).json({error:'Méthode non autorisée.'});
  const origin=req.headers.origin;
  if(origin){try{if(new URL(origin).host!==req.headers.host)return res.status(403).json({error:'Origine non autorisée.'})}catch{return res.status(403).json({error:'Origine non autorisée.'})}}
  const data=typeof req.body==='string'?(()=>{try{return JSON.parse(req.body)}catch{return {}}})():req.body||{};
  const field=(k,n)=>typeof data[k]==='string'?data[k].trim().slice(0,n):'';
  const name=field('name',120),email=field('email',180),company=field('company',160),subject=field('subject',80),message=field('message',3000);
  if(data.website)return res.status(400).json({error:'Demande invalide.'});
  if(!name||!/^\S+@\S+\.\S+$/.test(email)||/[\r\n]/.test(email)||!subjects.has(subject)||!message||data.consent!=='on')return res.status(400).json({error:'Merci de vérifier les champs et le consentement.'});
  if(!process.env.RESEND_API_KEY||!process.env.ELAB_CONTACT_EMAIL||!process.env.ELAB_FROM_EMAIL)return res.status(503).json({error:'L’envoi par e-mail n’est pas encore activé. Merci de réessayer ultérieurement.'});
  try{
    const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.ELAB_FROM_EMAIL,to:[process.env.ELAB_CONTACT_EMAIL],reply_to:email,subject:'E.L.A.B. — '+subject,text:`Nom : ${name}\nE-mail : ${email}\nÉtablissement : ${company||'Non renseigné'}\nObjet : ${subject}\n\n${message}`})});
    if(!result.ok)return res.status(502).json({error:'L’envoi n’a pas abouti. Veuillez réessayer.'});
    return res.status(200).json({ok:true});
  }catch{return res.status(502).json({error:'L’envoi n’a pas abouti. Veuillez réessayer.'})}
};
