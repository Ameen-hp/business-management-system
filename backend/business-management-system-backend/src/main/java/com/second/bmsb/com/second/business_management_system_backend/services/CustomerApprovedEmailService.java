package com.second.bmsb.com.second.business_management_system_backend.services;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
@Service
public class CustomerApprovedEmailService {
  private final JavaMailSender javaMailSender;
  
  public CustomerApprovedEmailService(JavaMailSender javaMailSender) {
	  this.javaMailSender = javaMailSender;
  }
  
  
  public void sendEmail(String to, String subject, String body) {

	    System.out.println("Starting email sending...");
	    System.out.println("Sending email to: " + to);

	    SimpleMailMessage message = new SimpleMailMessage();
	    message.setTo(to);
	    message.setSubject(subject);
	    message.setText(body);

	    javaMailSender.send(message);

	    System.out.println("Email sent successfully!");
	}
}
